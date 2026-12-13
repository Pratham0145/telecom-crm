"""
Tickets created by the AI assistant land here. Same shape as the tickets
in the CRM frontend (harbor-crm) so the two systems can share a database
in a real deployment — swap this module for calls to your real tickets
table/service and nothing else in the graph needs to change.
"""
import json
import time

from app.memory.redis_memory import get_client

TICKET_SEQ_KEY = "ticket_seq"
TICKET_SEQ_START = 1042  # keep parity with the CRM frontend's seed data


def _next_ticket_id() -> str:
    client = get_client()
    if not client.exists(TICKET_SEQ_KEY):
        client.set(TICKET_SEQ_KEY, TICKET_SEQ_START)
    seq = client.incr(TICKET_SEQ_KEY)
    return f"TCK-{seq}"


def create_ticket(
    issue: str,
    customer_phone: str,
    location: str,
    landmark: str,
    troubleshooting_log: list,
    priority: str = "medium",
    category: str = "Network",
) -> dict:
    client = get_client()
    ticket_id = _next_ticket_id()
    ticket = {
        "id": ticket_id,
        "subject": issue,
        "customer": customer_phone or "Unknown",
        "location": location,
        "landmark": landmark,
        "status": "open",
        "priority": priority,
        "category": category,
        "source": "AI Self-Care Assistant",
        "troubleshooting_log": troubleshooting_log,
        "createdAt": int(time.time() * 1000),
        "updatedAt": int(time.time() * 1000),
    }
    client.set(f"ticket:{ticket_id}", json.dumps(ticket))
    client.lpush("ticket_ids", ticket_id)
    return ticket


def get_ticket(ticket_id: str) -> dict | None:
    raw = get_client().get(f"ticket:{ticket_id}")
    return json.loads(raw) if raw else None


def list_tickets() -> list:
    client = get_client()
    ids = client.lrange("ticket_ids", 0, -1)
    out = []
    for tid in ids:
        raw = client.get(f"ticket:{tid}")
        if raw:
            out.append(json.loads(raw))
    return out


def update_ticket_status(ticket_id: str, status: str) -> dict | None:
    client = get_client()
    raw = client.get(f"ticket:{ticket_id}")
    if not raw:
        return None
    ticket = json.loads(raw)
    ticket["status"] = status
    ticket["updatedAt"] = int(time.time() * 1000)
    client.set(f"ticket:{ticket_id}", json.dumps(ticket))
    return ticket
