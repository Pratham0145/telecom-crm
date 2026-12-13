# Telecom CRM

Telecom CRM pairs an agent-facing CRM interface with an AI self-care service.
The AI assistant guides subscribers through telecom troubleshooting, escalates
unresolved issues into tickets, and broadcasts ticket events for the CRM UI.

## Repository layout

```
frontend/   Browser-based CRM interface and its reference Express API
backend/    FastAPI/LangGraph self-care assistant, Redis RAG, and tests
```

## Run the CRM interface

Open `frontend/index.html` in a browser for the in-memory demo. For the
reference event API, install Express and CORS, then run `node server.js` from
`frontend/`.

## Run the AI service

From `backend/`, create and activate a Python virtual environment, install the
dependencies, copy `.env.example` to `.env`, and add a Groq API key:

```bash
python -m venv venv
pip install -r requirements.txt
docker compose up -d redis-stack
python scripts/ingest.py
uvicorn app.main:app --reload
```

See each application's README for API details, local testing, and integration
notes.
