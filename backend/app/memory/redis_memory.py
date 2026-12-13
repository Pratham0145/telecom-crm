"""
Session memory — one JSON blob per session_id stored in Redis with a TTL.
This is the state LangGraph reads at the start of every turn and writes
back at the end, which is what lets the graph "remember" which SOP step
a customer is on between separate HTTP requests.
"""
import json
import redis

from app.config import settings

_client = None


def get_client() -> "redis.Redis":
    global _client
    if _client is None:
        _client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _client


def default_session() -> dict:
    return {
        "sop_id": None,
        "issue": None,
        "steps": [],
        "fallback_action": None,
        "current_step": 0,
        "total_steps": 0,
        # IDLE | IN_PROGRESS | AWAITING_TICKET_CONFIRM | AWAITING_TICKET_DETAILS | DONE
        "status": "IDLE",
        "ticket_required": False,
        "resolved": False,
        "ticket_draft": {},
        "ticket_id": None,
        "history": [],  # [{role: "user"|"assistant", content: str}, ...]
    }


def load_session(session_id: str) -> dict:
    raw = get_client().get(f"session:{session_id}")
    if raw:
        session = default_session()
        session.update(json.loads(raw))
        return session
    return default_session()


def save_session(session_id: str, session: dict) -> None:
    get_client().set(
        f"session:{session_id}",
        json.dumps(session),
        ex=settings.SESSION_TTL_SECONDS,
    )


def reset_session(session_id: str) -> None:
    get_client().delete(f"session:{session_id}")
