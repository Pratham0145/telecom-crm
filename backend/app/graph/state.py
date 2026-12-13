from typing import Any, TypedDict


class GraphState(TypedDict, total=False):
    session_id: str
    user_message: str
    session: dict[str, Any]      # persisted to Redis after every turn
    reply: str                   # text sent back to the widget
    quick_replies: list[str]     # e.g. ["Yes", "No"] for button UI
    event: dict[str, Any] | None  # non-null when this turn should notify the CRM
    _intent: str                 # scratch field: "issue" | "chitchat"
