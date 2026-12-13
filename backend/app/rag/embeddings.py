"""
Local sentence-transformer embeddings — runs on CPU, no API key required.
This keeps the RAG step free even though Groq itself doesn't offer an
embeddings endpoint on the free tier.
"""
from sentence_transformers import SentenceTransformer

from app.config import settings

_model = None


class LocalEmbedder:
    def __init__(self, model_name: str):
        self.model = SentenceTransformer(model_name)

    def embed_query(self, text: str) -> list:
        return self.model.encode(text, normalize_embeddings=True).tolist()

    def embed_documents(self, texts: list) -> list:
        return self.model.encode(texts, normalize_embeddings=True).tolist()


def get_embedder() -> LocalEmbedder:
    global _model
    if _model is None:
        _model = LocalEmbedder(settings.EMBEDDING_MODEL)
    return _model
