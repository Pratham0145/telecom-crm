"""
Thin wrapper around Groq's free-tier chat models via langchain-groq.
Three jobs, kept deliberately small and single-purpose so each is cheap
and fast (this runs on every single turn of the conversation):

  classify_intent()   -> "issue" | "chitchat"
  interpret_yes_no()  -> "yes" | "no" | "unclear"
  generate_reply()    -> free-form response for chit-chat / fallback turns
"""
from langchain_groq import ChatGroq

from app.config import settings

_llm = None

def get_llm() -> ChatGroq:
    global _llm
    if _llm is None:
        if not settings.GROQ_API_KEY:
            raise RuntimeError(
                "GROQ_API_KEY is not set. Get a free key at https://console.groq.com/keys "
                "and put it in your .env file."
            )

        _llm = ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model=settings.GROQ_MODEL,
            temperature=0.2,
        )
    return _llm


def classify_intent(user_message: str) -> str:
    """issue = describing a technical/billing problem. chitchat = anything else."""
    prompt = (
        "Classify the customer support message below as exactly one word: "
        '"issue" (a technical or billing problem that needs troubleshooting) '
        'or "chitchat" (a greeting, thanks, small talk, or something that is '
        "not a problem report).\n\n"
        f'Message: "{user_message}"\n\n'
        "Respond with exactly one word: issue or chitchat."
    )
    resp = get_llm().invoke(prompt)
    return "issue" if "issue" in resp.content.strip().lower() else "chitchat"


def interpret_yes_no(user_message: str) -> str:
    """Robust to natural phrasing beyond a literal 'yes'/'no'."""
    normalized = " ".join(user_message.strip().lower().split())
    if normalized in {"yes", "y", "yeah", "yep", "sure", "okay", "ok", "create ticket"}:
        return "yes"
    if normalized in {"no", "n", "nope", "not now", "cancel", "never mind"} or any(
        phrase in normalized for phrase in ("don't", "do not", "not create", "no thanks")
    ):
        return "no"

    prompt = (
        "The support assistant just asked the customer whether a "
        "troubleshooting step fixed their problem. The customer replied:\n\n"
        f'"{user_message}"\n\n'
        "Does this mean yes, no, or is the reply unclear / a completely different "
        "question (unclear)? "
        "Respond with exactly one word: yes, no, or unclear."
    )
    out = get_llm().invoke(prompt).content.strip().lower()
    if "yes" in out:
        return "yes"
    if "no" in out:
        return "no"
    return "unclear"


def generate_reply(system_prompt: str, user_message: str, history: list | None = None) -> str:
    messages = [("system", system_prompt)]
    for turn in (history or [])[-6:]:
        role = "assistant" if turn["role"] == "assistant" else "user"
        messages.append((role, turn["content"]))
    messages.append(("user", user_message))
    resp = get_llm().invoke(messages)
    return resp.content
