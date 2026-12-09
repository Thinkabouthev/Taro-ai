import asyncio
import logging
import math
from typing import Any, Optional
from pinecone import Pinecone
from app.core.config import settings
from app.models.schemas import SpreadCard

logger = logging.getLogger(__name__)


class PineconeRAGService:
    """
    Retrieves tarot card knowledge and semantically resonant archetypes
    from the existing Pinecone index without mutating or recreating it.
    """

    def __init__(self):
        self.api_key = settings.PINECONE_API_KEY
        self.host = settings.PINECONE_INDEX_HOST
        self.namespace = settings.PINECONE_NAMESPACE or "cards"
        self._client: Optional[Pinecone] = None
        self._index = None

    def _get_index(self):
        if not self.api_key or not self.host:
            return None
        if self._index is None:
            self._client = Pinecone(api_key=self.api_key)
            self._index = self._client.Index(host=self.host)
        return self._index

    @staticmethod
    def _normalize_vector(vec: list[float]) -> list[float]:
        norm = math.sqrt(sum(x * x for x in vec))
        if norm == 0:
            return vec
        return [x / norm for x in vec]

    @staticmethod
    def _average_vectors(vectors: list[list[float]]) -> Optional[list[float]]:
        if not vectors:
            return None
        dim = len(vectors[0])
        summed = [0.0] * dim
        for v in vectors:
            if len(v) != dim:
                continue
            for i, val in enumerate(v):
                summed[i] += val
        return PineconeRAGService._normalize_vector(summed)

    def _retrieve_sync(self, cards: list[SpreadCard], top_k_resonant: int = 3) -> dict[str, Any]:
        index = self._get_index()
        if index is None or not cards:
            return {"enabled": False, "drawn_records": {}, "resonant_cards": [], "sources": []}

        card_ids = [c.id for c in cards]
        drawn_id_set = set(card_ids)

        # 1. Fetch exact card vectors and rich metadata from Pinecone namespace
        fetched = index.fetch(ids=card_ids, namespace=self.namespace)
        vectors_map = getattr(fetched, "vectors", None) or {}

        drawn_records: dict[str, dict[str, Any]] = {}
        spread_vectors: list[list[float]] = []
        sources: list[str] = []

        for cid in card_ids:
            vec_obj = vectors_map.get(cid)
            if not vec_obj:
                continue
            meta = getattr(vec_obj, "metadata", None) or {}
            vals = getattr(vec_obj, "values", None) or []
            drawn_records[cid] = meta
            if vals:
                spread_vectors.append(list(vals))
            card_name = meta.get("name") or cid
            if card_name not in sources:
                sources.append(card_name)

        # 2. Query semantically resonant archetypes using the spread's centroid vector
        resonant_cards: list[dict[str, Any]] = []
        centroid = self._average_vectors(spread_vectors)
        if centroid:
            query_res = index.query(
                vector=centroid,
                top_k=len(card_ids) + top_k_resonant + 2,
                namespace=self.namespace,
                include_metadata=True
            )
            matches = getattr(query_res, "matches", None) or []
            for m in matches:
                if m.id in drawn_id_set:
                    continue
                meta = getattr(m, "metadata", None) or {}
                resonant_cards.append({
                    "id": m.id,
                    "name": meta.get("name", m.id),
                    "score": round(float(getattr(m, "score", 0.0)), 4),
                    "text": meta.get("text", ""),
                    "upright": meta.get("upright", ""),
                    "reversed": meta.get("reversed", ""),
                })
                if len(resonant_cards) >= top_k_resonant:
                    break

        return {
            "enabled": bool(drawn_records),
            "drawn_records": drawn_records,
            "resonant_cards": resonant_cards,
            "sources": sources,
        }

    async def retrieve_spread_context(
        self,
        cards: list[SpreadCard],
        top_k_resonant: int = 3
    ) -> dict[str, Any]:
        """Asynchronously retrieve card meanings and resonant archetypes from Pinecone."""
        try:
            return await asyncio.to_thread(self._retrieve_sync, cards, top_k_resonant)
        except Exception as e:
            logger.warning(f"Pinecone RAG retrieval failed, continuing with drawn card meanings: {e}")
            return {"enabled": False, "drawn_records": {}, "resonant_cards": [], "sources": []}


rag_service = PineconeRAGService()
