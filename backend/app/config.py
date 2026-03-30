from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    MONGODB_URI: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "sonar_ai"
    GROQ_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    AI_PROVIDER: str = "groq"
    AI_MODEL: str = "llama-3.3-70b-versatile"
    CONFIDENCE_THRESHOLD: float = 0.7
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # ElevenLabs settings
    ELEVENLABS_API_KEY: str = ""
    ELEVENLABS_VOICE_ID_EN: str = "21m00Tcm4TlvDq8ikWAM"
    ELEVENLABS_VOICE_ID_HI: str = "iheWwe31xAeFtzyqH38i"
    ELEVENLABS_VOICE_ID_TA: str = "iheWwe31xAeFtzyqH38i"
    ELEVENLABS_VOICE_ID_BN: str = "iheWwe31xAeFtzyqH38i"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
