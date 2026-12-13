import os
from dotenv import load_dotenv

# Environment variables supplied by Docker Compose must take precedence over a
# developer's local .env file. In a container, localhost is the API container,
# not the redis-stack service.
load_dotenv(override=False)

class Settings:
    def __init__(self):
        self.GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
        self.GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

        self.REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
        self.SOP_INDEX_NAME = os.getenv("SOP_INDEX_NAME", "sop_docs")
        self.SESSION_TTL_SECONDS = int(os.getenv("SESSION_TTL_SECONDS", "3600"))

        self.EMBEDDING_MODEL = os.getenv(
            "EMBEDDING_MODEL",
            "sentence-transformers/all-MiniLM-L6-v2"
        )

        self.CORS_ORIGIN = os.getenv("CORS_ORIGIN", "*")
        self.PORT = int(os.getenv("PORT", "8000"))

settings = Settings()
