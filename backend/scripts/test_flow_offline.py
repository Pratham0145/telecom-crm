"""
Runs the full conversation flow from the spec (network issue -> 5 failed
steps -> ticket creation) WITHOUT needing a live Redis or Groq — it patches
the LLM and RAG calls with simple rule-based stand-ins so you can verify
the graph wiring and node logic before wiring up real services.

    python scripts/test_flow_offline.py
"""
import sys
import json
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

SOPS = json.loads((Path(__file__).resolve().parent.parent / "data" / "sops.json").read_text())


def fake_classify_intent(msg):
    greetings = ("hi", "hello", "hey", "thanks", "thank you")
    return "chitchat" if msg.strip().lower() in greetings else "issue"


def fake_interpret_yes_no(msg):
    m = msg.strip().lower()
    if m in ("yes", "y"):
        return "yes"
    if m in ("no", "n"):
        return "no"
    return "unclear"


def fake_generate_reply(system_prompt, user_message, history=None):
    return "Hello! How can I help you today?"


def fake_search_sop(query, k=1, max_distance=0.65):
    q = query.lower()
    if "signal" in q or "network" in q:
        return next(s for s in SOPS if s["id"] == "network_sop_001")
    return None


class FakeMemory:
    """In-process stand-in for the Redis session store."""
    store = {}

    @classmethod
    def load_session(cls, session_id):
        from app.memory.redis_memory import default_session
        if session_id not in cls.store:
            cls.store[session_id] = default_session()
        return json.loads(json.dumps(cls.store[session_id]))  # deep copy

    @classmethod
    def save_session(cls, session_id, session):
        cls.store[session_id] = session


def run():
    with patch("app.graph.nodes.classify_intent", fake_classify_intent), \
         patch("app.graph.nodes.interpret_yes_no", fake_interpret_yes_no), \
         patch("app.graph.nodes.generate_reply", fake_generate_reply), \
         patch("app.graph.nodes.search_sop", fake_search_sop), \
         patch("app.api.events.broadcast", lambda e: print(f"\n  [EVENT BROADCAST] {e}\n")), \
         patch("app.api.tickets_store.create_ticket", lambda **kw: {**kw, "id": "TCK-9999", "subject": kw["issue"]}):

        from app.graph.build_graph import get_graph
        graph = get_graph()

        session_id = "test-session-1"
        script = [
            "Hi",
            "My network is not working",
            "No",   # airplane mode didn't help
            "No",   # restart didn't help
            "No",   # sim reinsert didn't help
            "No",   # manual network select didn't help
            "No",   # sim in another phone also failed
            "Create Ticket",
            "Bangalore",
            "9876543210",
            "Near Orion Mall",
        ]

        session = FakeMemory.load_session(session_id)
        for user_msg in script:
            result = graph.invoke({
                "session_id": session_id,
                "user_message": user_msg,
                "session": session,
            })
            session = result["session"]
            FakeMemory.save_session(session_id, session)

            print(f"USER: {user_msg}")
            print(f"BOT : {result['reply']}")
            if result.get("quick_replies"):
                print(f"      [{' | '.join(result['quick_replies'])}]")
            print(f"      (status={session['status']})\n")

        assert session["status"] == "DONE"
        assert session.get("ticket_id") == "TCK-9999"
        print("✅ Flow completed and ticket was created as expected.")


if __name__ == "__main__":
    run()
