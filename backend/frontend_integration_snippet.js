/**
 * How to wire the CRM's chat widget (harbor-crm.html / app.js) to this
 * backend instead of the mock API. Two changes:
 *
 *   1. Chat widget sends the customer's message to POST /api/chat instead
 *      of api.sendMessage(), and renders the bot's reply as an incoming
 *      "customer"-side... actually the AI's reply, quick-reply buttons,
 *      etc. This snippet is a minimal standalone widget you can drop into
 *      any customer-facing page (not the agent CRM) so customers self-serve
 *      before ever reaching a human agent.
 *
 *   2. The CRM (agent side) subscribes to GET /api/events/stream and feeds
 *      events into its existing onEvent() handler — no changes needed
 *      there, it already knows how to redirect to a ticket.
 */

const API_BASE = "http://localhost:8000";
const sessionId = crypto.randomUUID();

// ---- 1. Minimal customer-facing chat widget -> POST /api/chat ----------
async function sendToAssistant(message) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, message }),
  });
  const data = await res.json();
  // data.reply            -> render as a bot bubble
  // data.quick_replies     -> render as tappable buttons (e.g. ["Yes","No"])
  // data.session_status    -> "IN_PROGRESS" | "AWAITING_TICKET_DETAILS" | "DONE" ...
  // data.ticket_id          -> set once a ticket has been created
  return data;
}

// ---- 2. Agent-side CRM subscribes for live redirect ---------------------
// Add this near the top of app.js in the CRM, replacing the direct
// api.pushEvent -> onEvent in-page call with a real SSE subscription:
function subscribeToBackendEvents() {
  const stream = new EventSource(`${API_BASE}/api/events/stream`);
  stream.onmessage = (e) => {
    const event = JSON.parse(e.data);
    if (event.type === "connected") return;
    onEvent(event); // <- already defined in app.js; handles redirect/highlight/toast
  };
  stream.onerror = () => {
    // EventSource auto-reconnects; log if you want visibility into drops
    console.warn("Event stream disconnected, retrying...");
  };
}
// subscribeToBackendEvents();

// ---- Also swap the ticket/status calls in app.js's `api` object --------
// api.createTicket    -> POST   ${API_BASE}/api/tickets
// api.updateTicketStatus -> PUT ${API_BASE}/api/tickets/:id/status
// api.listTickets      -> GET   ${API_BASE}/api/tickets
// (the CRM's generic entity CRUD for customers/leads/etc. is unrelated to
//  this backend and can keep using its own mock API or a separate service)
