from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.api import events, tickets_store
from app.config import settings
from app.graph.build_graph import get_graph
from app.memory.redis_memory import load_session, reset_session, save_session

app = FastAPI(title="Telecom AI Self-Care Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.CORS_ORIGIN == "*" else [settings.CORS_ORIGIN],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------------------------- #
# Chat — the one endpoint the chat widget talks to                       #
# --------------------------------------------------------------------- #
class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    reply: str
    quick_replies: list[str] = []
    session_status: str
    ticket_id: Optional[str] = None


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    session = load_session(req.session_id)
    graph = get_graph()

    result = graph.invoke(
        {
            "session_id": req.session_id,
            "user_message": req.message,
            "session": session,
        }
    )

    save_session(req.session_id, result["session"])

    return ChatResponse(
        reply=result["reply"],
        quick_replies=result.get("quick_replies", []),
        session_status=result["session"]["status"],
        ticket_id=result["session"].get("ticket_id"),
    )


@app.post("/api/chat/reset")
def reset_chat(req: dict):
    reset_session(req.get("session_id", ""))
    return {"ok": True}


# --------------------------------------------------------------------- #
# Tickets — same contract as the CRM's own server.js, so both can share  #
# a database in production                                               #
# --------------------------------------------------------------------- #
@app.get("/api/tickets")
def list_tickets():
    return {"ok": True, "tickets": tickets_store.list_tickets()}


@app.get("/api/tickets/{ticket_id}")
def get_ticket(ticket_id: str):
    ticket = tickets_store.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"ok": True, "ticket": ticket}


class StatusUpdate(BaseModel):
    status: Literal["open", "pending", "resolved"]


@app.put("/api/tickets/{ticket_id}/status")
def set_ticket_status(ticket_id: str, body: StatusUpdate):
    ticket = tickets_store.update_ticket_status(ticket_id, body.status)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    events.broadcast(
        {
            "type": "status_change",
            "ticketId": ticket_id,
            "title": "Ticket status changed",
            "body": f"{ticket_id} is now {ticket['status']}",
        }
    )
    return {"ok": True, "ticket": ticket}



class TicketIn(BaseModel):
    subject: str
    customer: str
    priority: str = "medium"
    category: str = "General"

@app.post("/api/tickets", status_code=201)
def create_ticket(body: TicketIn):
    t = tickets_store.create_ticket(
        issue=body.subject, customer_phone=body.customer, location="",
        landmark="", troubleshooting_log=[], priority=body.priority,
        category=body.category,
    )
    events.broadcast({"type": "new_ticket", "ticketId": t["id"],
                      "title": "New ticket created",
                      "body": f"{t['id']} · {t['subject']}"})
    return {"ok": True, "ticket": t}



# --------------------------------------------------------------------- #
# Events — webhook in, SSE stream out. This is what the CRM frontend's   #
# EventSource subscribes to for the auto-redirect-to-ticket behaviour.   #
# --------------------------------------------------------------------- #
@app.post("/api/events")
def push_event(event: dict):
    events.broadcast(event)
    return {"ok": True}


@app.get("/api/events/stream")
async def stream_events():
    return StreamingResponse(
        events.event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/health")
def health():
    return {"ok": True}
