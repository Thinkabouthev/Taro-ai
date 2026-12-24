import asyncio
import datetime
import logging
from typing import Any, Optional
import httpx
from google import genai
from google.genai import types
from app.core.config import settings
from app.models.schemas import SpreadCard, InterpretResponse, TranslateReadingResponse
from app.services.rag_service import rag_service

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are an empathetic, intuitive Tarot interpreter. Analyze the provided tarot spread and retrieved "
    "archetype knowledge for the user.\n"
    "Guidelines:\n"
    "1. Keep your answer strictly between 3 and 5 sentences.\n"
    "2. Be insightful, warm, cohesive, and tailored directly to the user's question, spread positions, "
    "and upright/reversed orientations. Avoid fluff or overly dramatic language.\n"
    "3. Format key terms with clean Markdown (bolding key takeaways)."
)

TRANSLATION_SYSTEM_PROMPT = (
    "You are an expert literary translator specializing in Tarot readings. "
    "Translate the provided tarot interpretation accurately into the requested target language.\n"
    "Guidelines:\n"
    "1. Preserve the exact empathetic tone, meaning, sentence structure, and Markdown formatting (such as **bold** text).\n"
    "2. Preserve all card references, positions, and upright/reversed nuances naturally in the target language.\n"
    "3. Do NOT regenerate a new reading, add new advice, omit ideas, or include any preamble or commentary. "
    "Output only the translated interpretation."
)


LANGUAGE_INSTRUCTIONS = {
    "en": "English",
    "ru": "Russian (Русский) — write naturally, empathetically, and idiomatically in Russian",
    "kk": "Kazakh (Қазақ тілі) — write naturally, empathetically, and idiomatically in Kazakh (Cyrillic script). Translate 'Knight' cards as 'сері' / 'серісі' (e.g. Қылыштар серісі), not 'рыцарь'."
}


class AIService:
    def __init__(self):
        self.gemini_key = settings.GEMINI_API_KEY
        self.claude_key = settings.CLAUDE_API_KEY
        self.model = settings.GEMINI_MODEL or "gemini-3.8-flash"
        self.fallback_model = settings.GEMINI_FALLBACK_MODEL or "gemini-3.6-flash"
        self._genai_client: Optional[genai.Client] = None

    def _get_genai_client(self) -> Optional[genai.Client]:
        if not self.gemini_key:
            return None
        if self._genai_client is None:
            self._genai_client = genai.Client(api_key=self.gemini_key)
        return self._genai_client

    @staticmethod
    def _build_rag_prompt(
        cards: list[SpreadCard],
        user_question: Optional[str],
        rag_context: dict[str, Any],
        lang: str = "en"
    ) -> str:
        drawn_records = rag_context.get("drawn_records", {})
        resonant_cards = rag_context.get("resonant_cards", [])

        cards_context_list = []
        for idx, c in enumerate(cards, start=1):
            meta = drawn_records.get(c.id, {})
            orientation_upper = c.orientation.upper()
            oriented_meaning = (
                meta.get("upright") if c.orientation == "upright" else meta.get("reversed")
            ) or c.meaning
            full_card_text = meta.get("text")
            arcana = meta.get("arcana", "")
            suit = meta.get("suit")
            meta_tag = f"{arcana} arcana" + (f", {suit}" if suit else "") if arcana else ""

            entry = (
                f"{idx}. Position: **{c.position}** | Card: **{c.name}** ({orientation_upper}"
                f"{', ' + meta_tag if meta_tag else ''})\n"
                f"   - Active Meaning ({c.orientation}): {oriented_meaning}"
            )
            if full_card_text:
                entry += f"\n   - Retrieved Pinecone Card Context: {full_card_text}"
            cards_context_list.append(entry)

        cards_summary = "\n".join(cards_context_list)

        parts = [f"Drawn Spread & Retrieved Knowledge:\n{cards_summary}"]

        if resonant_cards:
            resonant_lines = [
                f"- {rc['name']} (similarity {rc['score']}): {rc['text']}"
                for rc in resonant_cards
                if rc.get("text")
            ]
            if resonant_lines:
                parts.append(
                    "Underlying Thematic Archetypes (from Pinecone vector similarity):\n"
                    + "\n".join(resonant_lines)
                )

        if user_question and user_question.strip():
            parts.append(f"Seeker's Question / Intention: \"{user_question.strip()}\"")
        else:
            parts.append("Seeker's Question / Intention: Open general guidance reading.")

        target_lang = LANGUAGE_INSTRUCTIONS.get(lang, LANGUAGE_INSTRUCTIONS["en"])
        parts.append(
            f"Target output language: {target_lang}.\n"
            "Synthesize a personalized, cohesive reading connecting the card positions, orientations, "
            "and retrieved meanings directly to the seeker's intention. "
            "Write your entire response strictly in the target output language. "
            "Remember: strictly 3 to 5 sentences with **bolded key takeaways**."
        )
        return "\n\n".join(parts)

    async def interpret_spread(
        self,
        cards: list[SpreadCard],
        user_question: Optional[str] = None,
        lang: str = "en"
    ) -> InterpretResponse:
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
        normalized_lang = lang if lang in ("en", "ru", "kk") else "en"

        # 1. Retrieve rich card context & semantic neighbors from Pinecone (RAG)
        rag_context = await rag_service.retrieve_spread_context(cards)
        rag_enabled = bool(rag_context.get("enabled"))
        rag_sources = rag_context.get("sources", [])

        # 2. Construct grounded RAG prompt
        prompt_text = self._build_rag_prompt(cards, user_question, rag_context, lang=normalized_lang)

        # 3. Call Google GenAI SDK (fast Flash-Lite models first for serverless speed, then Flash fallbacks)
        fallback_reason: Optional[str] = None
        client = self._get_genai_client()
        if client is None:
            fallback_reason = "GEMINI_API_KEY is not configured on the server"
        else:
            models_to_try = []
            for m in ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", self.model, self.fallback_model, "gemini-3.6-flash"]:
                if m and m not in models_to_try:
                    models_to_try.append(m)

            for model_name in models_to_try:
                per_model_timeout = 8.0 if "lite" in model_name else 12.0
                try:
                    interpretation = await asyncio.wait_for(
                        asyncio.to_thread(self._call_gemini_sdk_sync, client, model_name, prompt_text),
                        timeout=per_model_timeout
                    )
                    if interpretation:
                        return InterpretResponse(
                            interpretation=interpretation.strip(),
                            created_at=now_iso,
                            is_mock=False,
                            model_used=model_name,
                            rag_enabled=rag_enabled,
                            rag_sources=rag_sources
                        )
                except asyncio.TimeoutError:
                    fallback_reason = f"Gemini request timed out on {model_name}"
                    logger.warning(f"Gemini SDK call timed out after {per_model_timeout}s on {model_name}, trying next fallback")
                except Exception as e:
                    fallback_reason = f"Gemini error on {model_name}: {str(e)[:120]}"
                    logger.warning(f"Gemini SDK call failed on {model_name}: {e}")

        # 4. Optional Claude fallback if configured
        if self.claude_key:
            try:
                interpretation = await self._call_claude(prompt_text)
                if interpretation:
                    return InterpretResponse(
                        interpretation=interpretation.strip(),
                        created_at=now_iso,
                        is_mock=False,
                        model_used="claude-3-haiku",
                        rag_enabled=rag_enabled,
                        rag_sources=rag_sources
                    )
            except Exception as e:
                logger.warning(f"Claude API call failed, falling back to local synthesis: {e}")

        # 5. Resilient local synthesis fallback if all LLM providers are unreachable
        mock_text = self._generate_mock_interpretation(cards, user_question, rag_context, lang=normalized_lang)
        return InterpretResponse(
            interpretation=mock_text,
            created_at=now_iso,
            is_mock=True,
            model_used="oracle-fallback",
            rag_enabled=rag_enabled,
            rag_sources=rag_sources,
            fallback_reason=fallback_reason
        )

    def _build_translation_prompt(
        self,
        interpretation: str,
        target_lang: str,
        cards: Optional[list[SpreadCard]] = None,
        user_question: Optional[str] = None
    ) -> str:
        target_instruction = LANGUAGE_INSTRUCTIONS.get(target_lang, LANGUAGE_INSTRUCTIONS["en"])
        parts = [f"Target language: {target_instruction}."]

        if cards:
            card_refs = [
                f"- Position: {c.position} | Card: {c.name} ({c.orientation})"
                for c in cards
            ]
            parts.append("Card references in this reading (for consistent terminology):\n" + "\n".join(card_refs))

        if user_question and user_question.strip():
            parts.append(f"Original seeker question: \"{user_question.strip()}\"")

        parts.append(f"Original interpretation to translate:\n{interpretation.strip()}")
        parts.append("Return only the translated interpretation text, preserving all Markdown formatting.")
        return "\n\n".join(parts)

    async def translate_reading(
        self,
        interpretation: str,
        target_lang: str,
        cards: Optional[list[SpreadCard]] = None,
        user_question: Optional[str] = None,
        is_mock: bool = False
    ) -> TranslateReadingResponse:
        normalized_lang = target_lang if target_lang in ("en", "ru", "kk") else "en"
        prompt_text = self._build_translation_prompt(
            interpretation=interpretation,
            target_lang=normalized_lang,
            cards=cards,
            user_question=user_question
        )

        fallback_reason: Optional[str] = None
        client = self._get_genai_client()
        if client is None:
            fallback_reason = "GEMINI_API_KEY is not configured on the server"
        else:
            models_to_try = []
            for m in ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", self.model, self.fallback_model, "gemini-3.6-flash"]:
                if m and m not in models_to_try:
                    models_to_try.append(m)

            for model_name in models_to_try:
                per_model_timeout = 8.0 if "lite" in model_name else 12.0
                try:
                    translated = await asyncio.wait_for(
                        asyncio.to_thread(
                            self._call_gemini_sdk_sync,
                            client,
                            model_name,
                            prompt_text,
                            TRANSLATION_SYSTEM_PROMPT,
                            0.2,
                        ),
                        timeout=per_model_timeout
                    )
                    if translated and translated.strip():
                        return TranslateReadingResponse(
                            interpretation=translated.strip(),
                            target_lang=normalized_lang,
                            is_mock=False,
                            model_used=model_name,
                        )
                except asyncio.TimeoutError:
                    fallback_reason = f"Gemini translation timed out on {model_name}"
                    logger.warning(f"Gemini translation timed out after {per_model_timeout}s on {model_name}")
                except Exception as e:
                    fallback_reason = f"Gemini translation error on {model_name}: {str(e)[:120]}"
                    logger.warning(f"Gemini translation failed on {model_name}: {e}")

        if self.claude_key:
            try:
                translated = await self._call_claude(prompt_text, system_instruction=TRANSLATION_SYSTEM_PROMPT)
                if translated and translated.strip():
                    return TranslateReadingResponse(
                        interpretation=translated.strip(),
                        target_lang=normalized_lang,
                        is_mock=False,
                        model_used="claude-3-haiku",
                    )
            except Exception as e:
                logger.warning(f"Claude translation call failed: {e}")

        if cards and (client is None or is_mock):
            mock_text = self._generate_mock_interpretation(cards, user_question, rag_context=None, lang=normalized_lang)
            return TranslateReadingResponse(
                interpretation=mock_text,
                target_lang=normalized_lang,
                is_mock=True,
                model_used="oracle-fallback",
                fallback_reason=fallback_reason,
            )

        raise RuntimeError(fallback_reason or "Translation provider unavailable")

    def _call_gemini_sdk_sync(
        self,
        client: genai.Client,
        model_name: str,
        user_content: str,
        system_instruction: str = SYSTEM_PROMPT,
        temperature: float = 0.7,
    ) -> Optional[str]:
        config_kwargs = {
            "system_instruction": system_instruction,
            "temperature": temperature,
            "max_output_tokens": 450,
        }
        if "lite" not in model_name:
            config_kwargs["thinking_config"] = types.ThinkingConfig(thinking_budget=0)

        config = types.GenerateContentConfig(**config_kwargs)
        response = client.models.generate_content(
            model=model_name,
            contents=user_content,
            config=config,
        )
        return getattr(response, "text", None)

    async def _call_claude(self, user_content: str, system_instruction: str = SYSTEM_PROMPT) -> Optional[str]:
        url = "https://api.anthropic.com/v1/messages"
        headers = {
            "x-api-key": self.claude_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json"
        }
        payload = {
            "model": "claude-3-haiku-20240307",
            "max_tokens": 350,
            "system": system_instruction,
            "messages": [
                {"role": "user", "content": user_content}
            ]
        }
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                contents = data.get("content", [])
                if contents:
                    return contents[0].get("text", "")
        return None

    def _generate_mock_interpretation(
        self,
        cards: list[SpreadCard],
        user_question: Optional[str],
        rag_context: Optional[dict[str, Any]] = None,
        lang: str = "en"
    ) -> str:
        """
        Resilient 4-sentence fallback using retrieved Pinecone meanings if available.
        """
        drawn_records = (rag_context or {}).get("drawn_records", {})

        def get_meaning(card: SpreadCard) -> str:
            meta = drawn_records.get(card.id, {})
            m = meta.get("upright") if card.orientation == "upright" else meta.get("reversed")
            return (m or card.meaning).lower().rstrip(".")

        c1 = cards[0] if len(cards) > 0 else None
        c2 = cards[1] if len(cards) > 1 else None
        c3 = cards[2] if len(cards) > 2 else None

        if lang == "ru":
            q_intro = f"В ответ на ваш запрос «{user_question.strip()}» " if user_question and user_question.strip() else ""
            s1 = (
                f"{q_intro}вашу основу формирует карта **{c1.name} ({c1.orientation})** в позиции {c1.position}, отражающая **{get_meaning(c1)}**."
                if c1 else "Ваш путь начинается с момента ясного внутреннего осмысления."
            )
            s2 = (
                f"В позиции **{c2.position}** карта **{c2.name} ({c2.orientation})** подчеркивает **{get_meaning(c2)}** как ориентир для осознанных шагов."
                if c2 else "Обратите внимание на знаки вокруг ваших текущих решений."
            )
            s3 = (
                f"В перспективе **{c3.position}** карта **{c3.name} ({c3.orientation})** указывает на **{get_meaning(c3)}** и приносит ясность в развитии событий."
                if c3 else "Гармоничный результат проявится через терпение и искренность."
            )
            s4 = "Доверьтесь своей интуиции и делайте **взвешенные, осознанные шаги** в сторону того, что для вас по-настоящему важно."
            return f"{s1} {s2} {s3} {s4}"

        if lang == "kk":
            q_intro = f"«{user_question.strip()}» сұрағыңыз бойынша " if user_question and user_question.strip() else ""
            s1 = (
                f"{q_intro}негізгі тірегіңіз {c1.position} орнындағы **{c1.name} ({c1.orientation})** картасы арқылы көрініп, **{get_meaning(c1)}** мәнін ашады."
                if c1 else "Жолыңыз ішкі ойлану мен айқындық сәтінен басталады."
            )
            s2 = (
                f"**{c2.position}** орнындағы **{c2.name} ({c2.orientation})** картасы сабырлы әрі саналы қадам жасауға бағыттайтын **{get_meaning(c2)}** энергиясын көрсетеді."
                if c2 else "Қазіргі таңдауларыңыздың айналасындағы белгілерге мұқият болыңыз."
            )
            s3 = (
                f"**{c3.position}** бағытында **{c3.name} ({c3.orientation})** картасы алдағы оқиғаларға айқындық әкелетін **{get_meaning(c3)}** үрдісін меңзейді."
                if c3 else "Сабыр мен шынайылық арқылы үйлесімді нәтижеге жетесіз."
            )
            s4 = "Ішкі түйсігіңізге сеніп, өзіңіз үшін маңызды бағытта **байыпты әрі саналы қадамдар** жасаңыз."
            return f"{s1} {s2} {s3} {s4}"

        q_intro = f"Regarding your inquiry, \"{user_question.strip()}\", " if user_question and user_question.strip() else ""

        s1 = (
            f"{q_intro}Your journey is anchored by **{c1.name} ({c1.orientation})** in {c1.position}, "
            f"showing that **{get_meaning(c1)}** shapes your foundation."
            if c1 else "Your path begins with a clear moment of reflection."
        )
        s2 = (
            f"In the **{c2.position}** position, **{c2.name} ({c2.orientation})** highlights **{get_meaning(c2)}** "
            f"as an invitation to move forward with steady awareness."
            if c2 else "Stay attentive to the quiet signals around your current choices."
        )
        s3 = (
            f"Looking toward **{c3.position}**, **{c3.name} ({c3.orientation})** points toward **{get_meaning(c3)}**, "
            f"offering meaningful clarity as events unfold."
            if c3 else "A balanced outcome will emerge through patience and honesty."
        )
        s4 = "Trust your intuition and take **grounded, intentional steps** aligned with what matters most."

        return f"{s1} {s2} {s3} {s4}"


ai_service = AIService()
