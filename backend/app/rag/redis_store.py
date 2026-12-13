"""
RAG layer on top of Redis Stack. Uses RediSearch's native vector field
(HNSW + cosine distance) rather than a higher-level wrapper library, so the
only dependency is `redis` itself talking to a real redis-stack instance
(the plain `redis:alpine` image does NOT include RediSearch — you need
`redis/redis-stack` or `redis/redis-stack-server`, see docker-compose.yml).

Documents are stored as Redis hashes under the `sop:` prefix:
  sop_id, issue, raw (full JSON of the SOP), embedding (float32 bytes)
"""
import json
from pathlib import Path

import numpy as np
from redis.commands.search.field import TextField, VectorField
from redis.commands.search.indexDefinition import IndexDefinition, IndexType
from redis.commands.search.query import Query

from app.config import settings
from app.memory.redis_memory import get_client
from app.rag.embeddings import get_embedder

VECTOR_DIM = 384  # output size of all-MiniLM-L6-v2
DOC_PREFIX = "sop:"


def _index_exists(client, index_name: str) -> bool:
    try:
        client.ft(index_name).info()
        return True
    except Exception:
        return False


def ensure_index() -> None:
    client = get_client()
    index_name = settings.SOP_INDEX_NAME
    if _index_exists(client, index_name):
        return
    schema = (
        TextField("issue"),
        TextField("sop_id"),
        TextField("raw"),
        VectorField(
            "embedding",
            "HNSW",
            {"TYPE": "FLOAT32", "DIM": VECTOR_DIM, "DISTANCE_METRIC": "COSINE"},
        ),
    )
    client.ft(index_name).create_index(
        schema,
        definition=IndexDefinition(prefix=[DOC_PREFIX], index_type=IndexType.HASH),
    )
    print(f"Created RediSearch index '{index_name}'")


def ingest_sops(path: str = "data/sops.json") -> None:
    """Run once (or whenever data/sops.json changes) to (re)load the KB."""
    ensure_index()
    client = get_client()
    embedder = get_embedder()

    sops = json.loads(Path(path).read_text())
    for sop in sops:
        search_text = sop["issue"] + ". " + " ".join(sop.get("keywords", []))
        vector = np.array(embedder.embed_query(search_text), dtype=np.float32).tobytes()
        client.hset(
            f"{DOC_PREFIX}{sop['id']}",
            mapping={
                "sop_id": sop["id"],
                "issue": sop["issue"],
                "raw": json.dumps(sop),
                "embedding": vector,
            },
        )
    print(f"Ingested {len(sops)} SOP documents into index '{settings.SOP_INDEX_NAME}'")


def ensure_sops_ingested(path: str = "data/sops.json") -> None:
    """Create and seed the SOP index on the first chat after a fresh deploy."""
    ensure_index()
    client = get_client()
    if not next(client.scan_iter(match=f"{DOC_PREFIX}*", count=1), None):
        ingest_sops(path)


def search_sop(query_text: str, k: int = 1, max_distance: float = 0.65) -> dict | None:
    """
    KNN search over the SOP index. Cosine *distance* (0 = identical,
    2 = opposite) is returned as `score` by RediSearch — lower is better.
    `max_distance` is a similarity gate below which we treat the match as
    "no relevant SOP found"; tune it against your own KB once you have
    real traffic, this default is a reasonable starting point for short
    issue-style queries.
    """
    client = get_client()
    embedder = get_embedder()
    ensure_sops_ingested()

    vector = np.array(embedder.embed_query(query_text), dtype=np.float32).tobytes()
    q = (
        Query(f"*=>[KNN {k} @embedding $vec AS score]")
        .sort_by("score")
        .return_fields("sop_id", "issue", "raw", "score")
        .dialect(2)
    )
    results = client.ft(settings.SOP_INDEX_NAME).search(q, query_params={"vec": vector})
    if not results.docs:
        return None

    top = results.docs[0]
    if float(top.score) > max_distance:
        return None
    return json.loads(top.raw)
