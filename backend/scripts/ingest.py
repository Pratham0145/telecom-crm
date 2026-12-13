"""
Run once to (re)load data/sops.json into the Redis Stack vector index.

    python scripts/ingest.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.rag.redis_store import ingest_sops  # noqa: E402

if __name__ == "__main__":
    ingest_sops("data/sops.json")
