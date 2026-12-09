import os
from pathlib import Path
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

# Load .env file from backend or project root directory
backend_env_path = Path(__file__).resolve().parent.parent.parent / ".env"
root_env_path = Path(__file__).resolve().parent.parent.parent.parent / ".env"
if backend_env_path.exists():
    load_dotenv(dotenv_path=backend_env_path)
if root_env_path.exists():
    load_dotenv(dotenv_path=root_env_path)


class Settings(BaseSettings):
    PROJECT_NAME: str = "Tarot AI API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    # AI Engine Keys (Google GenAI SDK)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    GEMINI_FALLBACK_MODEL: str = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite")
    CLAUDE_API_KEY: str = os.getenv("CLAUDE_API_KEY", "")

    # Pinecone Vector Database (Existing index)
    PINECONE_API_KEY: str = os.getenv("PINECONE_API_KEY", "")
    PINECONE_INDEX_HOST: str = os.getenv(
        "PINECONE_INDEX_HOST",
        "https://tarotapi-6vgzuna.svc.aped-4627-b74a.pinecone.io"
    )
    PINECONE_INDEX_NAME: str = os.getenv("PINECONE_INDEX_NAME", "tarotapi")
    PINECONE_NAMESPACE: str = os.getenv("PINECONE_NAMESPACE", "cards")

    # CORS
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "*"
    ]

    # Path to cards.json
    CARDS_DATA_PATH: Path = Path(__file__).resolve().parent.parent / "data" / "cards.json"

    model_config = {
        "env_file": ".env",
        "extra": "ignore"
    }


settings = Settings()
