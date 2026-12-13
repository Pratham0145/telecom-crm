/**
 * Reference backend for Harbor CRM (index.html + app.js).
 *
 * Pattern: one generic REST resource per module, plus a dedicated
 * ticket/status workflow and a webhook + SSE stream for backend-driven
 * UI redirects. Swap the frontend's mock `api` object for fetch() calls
 * to these routes and nothing else in the UI needs to change.
 *
 *  GENERIC MODULES (customers, contacts, leads, opportunities, quotes,
 *  orders, invoices, tasks, notes, documents, products, campaigns, team):
 *   GET    /api/:type            list
 *   POST   /api/:type            create
 *   GET    /api/:type/:id        get one
 *   PUT    /api/:type/:id        update / move kanban stage
 *   DELETE /api/:type/:id        delete
 *
 *  TICKETS (support module — has a status workflow):
 *   POST   /api/tickets                create ticket
 *   GET    /api/tickets                list tickets
 *   GET    /api/tickets/:id            get one / check status
 *   PUT    /api/tickets/:id/status     update status
 *
 *  CHAT:
 *   POST   /api/chat/messages          send a message
 *   GET    /api/chat/messages/:ticketId  get message history
 *
 *  EVENTS (drives the UI's auto-redirect):
 *   POST   /api/events                 backend -> UI webhook
 *   GET    /api/events/stream          SSE stream the UI subscribes to
 *
 * Run:  npm install express cors
 *       node server.js
 */

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

/* ---------------------------------------------------------------------- */
/* In-memory store — replace with your real database.                     */
/* ---------------------------------------------------------------------- */

const GENERIC_TYPES = [
  "customers", "contacts", "leads", "opportunities",
  "quotes", "orders", "invoices", "tasks", "notes",
  "documents", "products", "campaigns", "team",
];

const db = {};
GENERIC_TYPES.forEach((t) => (db[t] = new Map()));

let seq = 1;
const nextId = (type) => `${type.slice(0, 3)}-${seq++}`;

let ticketSeq = 1042;
let messageSeq = 1;
const tickets = new Map();
const messages = new Map();

/* ---------------------------------------------------------------------- */
/* SSE subscribers                                                        */
/* ---------------------------------------------------------------------- */

const subscribers = new Set();
function broadcast(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of subscribers) res.write(payload);
}

app.get("/api/events/stream", (req, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.flushHeaders();
  res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
  subscribers.add(res);
  req.on("close", () => subscribers.delete(res));
});

// POST /api/events  { type, ticketId?, title, body }
app.post("/api/events", (req, res) => {
  const { type, ticketId = null, title, body } = req.body || {};
  if (!type || !title) return res.status(400).json({ ok: false, error: "type and title are required" });
  broadcast({ type, ticketId, title, body: body || "" });
  res.json({ ok: true });
});

/* ---------------------------------------------------------------------- */
/* Generic CRUD for every module in GENERIC_TYPES                         */
/* ---------------------------------------------------------------------- */

GENERIC_TYPES.forEach((type) => {
  // GET /api/:type
  app.get(`/api/${type}`, (req, res) => {
    res.json({ ok: true, records: [...db[type].values()] });
  });

  // POST /api/:type
  app.post(`/api/${type}`, (req, res) => {
    const id = nextId(type);
    const record = { id, ...req.body };
    db[type].set(id, record);
    broadcast({ type: `${type}_created`, ticketId: null, title: `New ${type.replace(/s$/, "")} created`, body: record.name || record.title || record.customer || "" });
    res.status(201).json({ ok: true, record });
  });

  // GET /api/:type/:id
  app.get(`/api/${type}/:id`, (req, res) => {
    const record = db[type].get(req.params.id);
    if (!record) return res.status(404).json({ ok: false, error: "not_found" });
    res.json({ ok: true, record });
  });

  // PUT /api/:type/:id  (also used to move kanban stage for leads/opportunities)
  app.put(`/api/${type}/:id`, (req, res) => {
    const record = db[type].get(req.params.id);
    if (!record) return res.status(404).json({ ok: false, error: "not_found" });
    Object.assign(record, req.body);
    res.json({ ok: true, record });
  });

  // DELETE /api/:type/:id
  app.delete(`/api/${type}/:id`, (req, res) => {
    db[type].delete(req.params.id);
    res.json({ ok: true });
  });
});

/* ---------------------------------------------------------------------- */
/* Tickets (support module)                                                */
/* ---------------------------------------------------------------------- */

// POST /api/tickets  { subject, customer, priority, category }
app.post("/api/tickets", (req, res) => {
  const { subject, customer, priority = "medium", category = "General" } = req.body || {};
  if (!subject || !customer) return res.status(400).json({ ok: false, error: "subject and customer are required" });
  const ticket = { id: `TCK-${ticketSeq++}`, subject, customer, status: "open", priority, category, createdAt: Date.now(), updatedAt: Date.now() };
  tickets.set(ticket.id, ticket);
  messages.set(ticket.id, []);
  broadcast({ type: "new_ticket", ticketId: ticket.id, title: "New ticket created", body: `${ticket.id} · ${ticket.subject}` });
  res.status(201).json({ ok: true, ticket });
});

// GET /api/tickets
app.get("/api/tickets", (req, res) => {
  res.json({ ok: true, tickets: [...tickets.values()].sort((a, b) => b.createdAt - a.createdAt) });
});

// GET /api/tickets/:id  — also how you "check status" of a ticket
app.get("/api/tickets/:id", (req, res) => {
  const ticket = tickets.get(req.params.id);
  if (!ticket) return res.status(404).json({ ok: false, error: "not_found" });
  res.json({ ok: true, ticket });
});

// PUT /api/tickets/:id/status  { status: "open" | "pending" | "resolved" }
app.put("/api/tickets/:id/status", (req, res) => {
  const ticket = tickets.get(req.params.id);
  if (!ticket) return res.status(404).json({ ok: false, error: "not_found" });
  const { status } = req.body || {};
  if (!["open", "pending", "resolved"].includes(status)) return res.status(400).json({ ok: false, error: "invalid status" });
  ticket.status = status;
  ticket.updatedAt = Date.now();
  broadcast({ type: "status_change", ticketId: ticket.id, title: "Ticket status changed", body: `${ticket.id} is now ${status}` });
  res.json({ ok: true, ticket });
});

/* ---------------------------------------------------------------------- */
/* Chat                                                                    */
/* ---------------------------------------------------------------------- */

// POST /api/chat/messages  { ticketId, text, from }
app.post("/api/chat/messages", (req, res) => {
  const { ticketId, text, from = "agent" } = req.body || {};
  if (!ticketId || !text) return res.status(400).json({ ok: false, error: "ticketId and text are required" });
  if (!tickets.has(ticketId)) return res.status(404).json({ ok: false, error: "ticket_not_found" });
  const msg = { id: messageSeq++, from, text, at: Date.now() };
  messages.get(ticketId).push(msg);
  if (from === "customer") {
    broadcast({ type: "new_message", ticketId, title: "Customer replied", body: `New message on ${ticketId}` });
  }
  res.status(201).json({ ok: true, message: msg });
});

// GET /api/chat/messages/:ticketId
app.get("/api/chat/messages/:ticketId", (req, res) => {
  const list = messages.get(req.params.ticketId);
  if (!list) return res.status(404).json({ ok: false, error: "ticket_not_found" });
  res.json({ ok: true, messages: list });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Harbor CRM API listening on :${PORT}`));
