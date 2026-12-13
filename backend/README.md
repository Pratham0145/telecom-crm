# Telecom AI Self-Care Assistant — LangGraph Backend

A working implementation of the guided-troubleshooting flow from your spec:
intent detection → RAG lookup of the right SOP → step-by-step confirmation
→ ticket creation with collected details → an event broadcast that the CRM
frontend uses to auto-redirect the agent's screen to the new ticket.

```
Customer message
      │
      ▼
 detect_intent (Groq) ──chitchat──► reply directly
      │ issue
      ▼
 rag_search (Redis Stack KNN) ──► retrieve SOP, present Step 1
      │
      ▼
 handle_confirmation (Groq interprets Yes/No)
      │
      ├─ yes ─────────────────────► resolved, ask "anything else?"
      ├─ no, more steps ──────────► present next step (loop)
      └─ no, out of steps ────────► offer to raise a ticket
                                          │
                                          ▼
                                   ticket_confirm
                                          │ yes
                                          ▼
                              collect_ticket_details
                            (location → phone → landmark)
                                          │
                                          ▼
                                   create ticket + broadcast
                                   "new_ticket" event over SSE
```

## Why each piece is there

- **LangGraph** — owns the routing logic. Each HTTP request is one
  `graph.invoke()` call; which node runs is decided by the *persisted*
  `session["status"]` (IDLE, IN_PROGRESS, AWAITING_TICKET_CONFIRM,
  AWAITING_TICKET_DETAILS, DONE), which is what makes it "wait" for the
  customer's next message across separate requests.
- **Redis Stack** — doubles as the RAG vector store (RediSearch's native
  vector field, HNSW + cosine) *and* the session memory store. One
  service, two jobs.
- **Groq** — three small, cheap calls per turn: classify intent, interpret
  a yes/no answer robustly (handles "nope", "still broken", etc., not just
  literal "no"), and a general fallback reply for small talk.
- **sentence-transformers** — local embedding model for the RAG step, so
  retrieval doesn't cost an API call or need its own key.

## Setup

### 1. Start Redis Stack

```bash
docker compose up -d redis-stack
```

(Plain `redis:alpine` does **not** include RediSearch — you need the
`redis/redis-stack` image, which is already in `docker-compose.yml`.
RedisInsight is exposed on `:8001` if you want to browse the index visually.)

### 2. Install dependencies

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
```

### 3. Configure

```bash
cp .env.example .env
# then edit .env and add your free Groq API key from https://console.groq.com/keys
```

### 4. Load the knowledge base into Redis

```bash
python scripts/ingest.py
```

Re-run this any time you edit `data/sops.json` (it's an upsert, safe to
re-run).

### 5. Run the API

```bash
uvicorn app.main:app --reload
```

## Try it

```bash
# Turn 1
curl -X POST localhost:8000/api/chat -H "Content-Type: application/json" \
  -d '{"session_id":"demo1","message":"My network is not working"}'

# Turn 2 (reply "No" a few times to walk through all 5 steps)
curl -X POST localhost:8000/api/chat -H "Content-Type: application/json" \
  -d '{"session_id":"demo1","message":"No"}'

# ...eventually...
curl -X POST localhost:8000/api/chat -H "Content-Type: application/json" \
  -d '{"session_id":"demo1","message":"Create Ticket"}'
```

Watch the ticket get created:

```bash
curl localhost:8000/api/tickets
```

Watch the live event stream (open in a second terminal while you run the
curl calls above — you'll see the `new_ticket` event the moment the ticket
is created):

```bash
curl -N localhost:8000/api/events/stream
```

## Offline sanity test (no Redis/Groq needed)

`scripts/test_flow_offline.py` patches out the LLM and RAG calls with
simple rule-based stand-ins and runs the exact conversation from your spec
(network issue → 5 failed steps → ticket creation) through the **real**
graph and node code, so you can verify the state machine logic before
wiring up live services:

```bash
python scripts/test_flow_offline.py
```

Expected: it prints the full conversation turn by turn and ends with
`✅ Flow completed and ticket was created as expected.`

## Wiring into the CRM frontend

See `frontend_integration_snippet.js` for the two integration points:

1. A customer-facing chat widget posts each message to `POST /api/chat`
   and renders `reply` + `quick_replies` (`["Yes","No"]`,
   `["Create Ticket","Not Now"]`, etc.) as bot bubbles / tap targets.
2. The agent-side CRM subscribes to `GET /api/events/stream` with a plain
   `EventSource` and feeds events straight into the `onEvent()` handler
   that's already in the CRM's `app.js` — no changes needed there, it
   already knows how to redirect to the ticket, highlight it, and pop a
   toast. This is the same event contract as the CRM's own `server.js`
   reference backend, so both can publish to the same stream.

## Endpoint map

| Purpose | Endpoint |
|---|---|
| Chat with the assistant | `POST /api/chat` |
| Reset a session (testing) | `POST /api/chat/reset` |
| List tickets | `GET /api/tickets` |
| Get / check status of one ticket | `GET /api/tickets/{id}` |
| Update ticket status | `PUT /api/tickets/{id}/status` |
| Push an arbitrary event | `POST /api/events` |
| Subscribe to live events (drives UI redirect) | `GET /api/events/stream` (SSE) |
| Health check | `GET /health` |

## Extending the knowledge base

Add a new entry to `data/sops.json` following the existing shape
(`id`, `issue`, `keywords`, `steps[]`, `fallback_action`), then re-run
`python scripts/ingest.py`. No code changes needed — `rag_search_node`
retrieves whichever SOP is the closest vector match to the customer's
message.

## Known tuning knob

`search_sop()`'s `max_distance` parameter (in `app/rag/redis_store.py`)
gates how close a match has to be before it's treated as "found." The
default is a reasonable starting point but you should tune it against
your real SOP set and real customer phrasing once you have traffic —
too loose and unrelated issues match the wrong SOP, too tight and valid
issues fall through to "I couldn't find a guide for that."

## Notes on dependency pinning

`redis-py` renamed `redis.commands.search.indexDefinition` to
`index_definition` in a later major version. This project is pinned to
`redis==5.0.8`, which still uses the old (camelCase) path used in
`app/rag/redis_store.py`. If you intentionally upgrade `redis-py`, update
that import to match.
