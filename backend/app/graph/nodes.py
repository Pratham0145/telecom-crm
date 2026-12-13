"""
Each function is one node in the graph and mirrors one box in the flow
diagram from the spec:

    Intent Detection -> RAG Search -> Retrieve SOP -> present step
    -> wait for Yes/No -> (resolved | next step | offer ticket)
    -> collect ticket details -> create ticket -> notify CRM

A LangGraph "turn" = one HTTP request = one pass through exactly one of
these nodes (except detect_intent, which can fall through into
rag_search within the same turn when the message is a fresh issue
report). Which node runs is decided by app.graph.build_graph based on
session["status"], which is persisted in Redis between requests — that
persisted status is what lets the flow "wait" for the customer's next
message across separate API calls.
"""
from app.api import events, tickets_store
from app.llm.groq_client import classify_intent, generate_reply, interpret_yes_no
from app.rag.redis_store import search_sop

GENERIC_SYSTEM_PROMPT = (
    "You are ABC Telecom's support assistant. Be warm, concise (2-3 sentences max), "
    "and helpful. If the customer is greeting you or making small talk, respond "
    "briefly and ask how you can help with their connection, billing, or account."
)

TICKET_FIELDS = [
    ("location", "What's your location (city)?"),
    ("customer_phone", "Could you please share the affected mobile number?"),
    ("landmark", "Please provide a nearby landmark."),
]


def _reply(state, text, quick_replies=None, event=None):
    state["reply"] = text
    state["quick_replies"] = quick_replies or []
    state["event"] = event
    state["session"]["history"].append({"role": "assistant", "content": text})
    return state


def _log_user_turn(state):
    state["session"]["history"].append({"role": "user", "content": state["user_message"]})


# --------------------------------------------------------------------- #
# 1. Intent detection — entry point whenever there's no SOP in progress #
# --------------------------------------------------------------------- #
def detect_intent_node(state):
    _log_user_turn(state)
    session = state["session"]

    intent = classify_intent(state["user_message"])
    state["_intent"] = intent

    if intent != "issue":
        text = generate_reply(GENERIC_SYSTEM_PROMPT, state["user_message"], session["history"])
        session["status"] = "IDLE"
        return _reply(state, text)

    # intent == "issue": fall through to rag_search in the same turn
    # A fresh issue must not inherit the id/resolution from a prior one.
    session["ticket_id"] = None
    session["resolved"] = False
    return state


# --------------------------------------------------------------------- #
# 2. RAG search — retrieve the matching SOP and present its first step   #
# --------------------------------------------------------------------- #
def rag_search_node(state):
    session = state["session"]
    sop = search_sop(state["user_message"], k=1)

    if not sop:
        session["status"] = "AWAITING_TICKET_CONFIRM"
        session["issue"] = state["user_message"]
        session["ticket_required"] = True
        session["steps"] = []
        session["fallback_action"] = {"type": "create_ticket", "message": ""}
        text = (
            "I'm sorry, I couldn't find a specific guide for that. Could you describe "
            "the issue a little more, or would you like me to raise a support ticket directly?"
        )
        return _reply(state, text, quick_replies=["Create Ticket", "Not Now"])

    session["sop_id"] = sop["id"]
    session["issue"] = sop["issue"]
    session["steps"] = sop["steps"]
    session["fallback_action"] = sop["fallback_action"]
    session["total_steps"] = len(sop["steps"])
    session["current_step"] = 1
    session["status"] = "IN_PROGRESS"

    step = sop["steps"][0]
    text = (
        f"I found a troubleshooting guide that may help. Let's go through it step by step.\n\n"
        f"Step {step['step']}: {step['title']}\n{step['instruction']}\n\n"
        f"Did this solve your problem?"
    )
    return _reply(state, text, quick_replies=["Yes", "No"])


# --------------------------------------------------------------------- #
# 3. Handle Yes/No confirmation for the current SOP step                 #
# --------------------------------------------------------------------- #
def handle_confirmation_node(state):
    _log_user_turn(state)
    session = state["session"]
    answer = interpret_yes_no(state["user_message"])

    if answer == "unclear":
        step = session["steps"][session["current_step"] - 1]
        text = f'Just to confirm — did the step above ("{step["title"]}") solve your problem? Please reply Yes or No.'
        return _reply(state, text, quick_replies=["Yes", "No"])

    if answer == "yes":
        session["resolved"] = True
        session["status"] = "IDLE"
        text = "Great! \U0001F389 I'm happy to know that's resolved. Would you like help with anything else today?"
        return _reply(state, text, quick_replies=["No, that's all"])

    # answer == "no"
    if session["current_step"] < session["total_steps"]:
        session["current_step"] += 1
        step = session["steps"][session["current_step"] - 1]
        text = (
            f"No worries, let's try the next step.\n\n"
            f"Step {step['step']}: {step['title']}\n{step['instruction']}\n\n"
            f"Did this solve your problem?"
        )
        return _reply(state, text, quick_replies=["Yes", "No"])

    # last step also failed -> offer to raise a ticket
    session["status"] = "AWAITING_TICKET_CONFIRM"
    session["ticket_required"] = True
    text = session["fallback_action"]["message"]
    return _reply(state, text, quick_replies=["Create Ticket", "Not Now"])


# --------------------------------------------------------------------- #
# 4. Confirm whether to raise a ticket                                   #
# --------------------------------------------------------------------- #
def ticket_confirm_node(state):
    _log_user_turn(state)
    session = state["session"]
    # "Create Ticket" is the explicit quick reply. Everything else is
    # decided by a yes/no interpretation, so "no, don't create a ticket"
    # can never be treated as approval merely because it contains "create".
    normalized = " ".join(state["user_message"].strip().lower().split())
    wants_ticket = normalized in {"create ticket", "raise a ticket"} or (
        interpret_yes_no(state["user_message"]) == "yes"
    )

    if not wants_ticket:
        session["status"] = "IDLE"
        text = "No problem. Is there anything else I can help you with today?"
        return _reply(state, text, quick_replies=["No, that's all"])

    session["status"] = "AWAITING_TICKET_DETAILS"
    session["ticket_draft"] = {}
    text = "Sure. I'll need a few details.\n\nWhat's your location (city)?"
    return _reply(state, text)


# --------------------------------------------------------------------- #
# 5. Collect ticket details one field at a time, then create the ticket  #
# --------------------------------------------------------------------- #
def collect_ticket_details_node(state):
    _log_user_turn(state)
    session = state["session"]
    draft = session.setdefault("ticket_draft", {})

    filled = len(draft)
    if filled < len(TICKET_FIELDS):
        field_key, _ = TICKET_FIELDS[filled]
        draft[field_key] = state["user_message"].strip()

    filled = len(draft)
    if filled < len(TICKET_FIELDS):
        _, question = TICKET_FIELDS[filled]
        return _reply(state, question)

    # all fields collected -> create the ticket
    steps_done = [s["title"] for s in session.get("steps", [])[: session.get("current_step", 0)]]

    ticket = tickets_store.create_ticket(
        issue=session.get("issue", "Unspecified issue"),
        customer_phone=draft.get("customer_phone", ""),
        location=draft.get("location", ""),
        landmark=draft.get("landmark", ""),
        troubleshooting_log=steps_done,
    )
    session["status"] = "DONE"
    session["ticket_id"] = ticket["id"]

    checklist = "\n".join(f"\u2714 {t}" for t in steps_done) or "\u2014"
    text = (
        f"Here's your ticket summary:\n\n"
        f"Issue: {session.get('issue')}\n\n"
        f"Troubleshooting completed:\n{checklist}\n\n"
        f"Status: Issue Not Resolved\n\n"
        f"Ticket Created Successfully\nTicket ID: {ticket['id']}\n\n"
        f"Our team will investigate and update you shortly. Is there anything else I can help with?"
    )

    # This is the event the CRM frontend's SSE listener picks up to
    # auto-redirect the agent's screen straight to this ticket.
    event = {
        "type": "new_ticket",
        "ticketId": ticket["id"],
        "title": "New ticket created by AI Assistant",
        "body": f"{ticket['id']} \u00b7 {ticket['subject']} (raised via self-care chatbot)",
    }
    events.broadcast(event)

    return _reply(state, text, quick_replies=["No, that's all"], event=event)
