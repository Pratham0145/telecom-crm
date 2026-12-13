"""
Wires the nodes in nodes.py into an actual LangGraph StateGraph.

Routing is entirely driven by `session["status"]`, which is persisted in
Redis between HTTP calls (see app/memory/redis_memory.py). That's what
gives the appearance of the graph "waiting" for the customer's next
message — each request is really a fresh graph.invoke() that resumes at
the right node because the previous turn's node saved status.

    IDLE / DONE               -> detect_intent  (-> rag_search if it's an issue)
    IN_PROGRESS                -> handle_confirmation
    AWAITING_TICKET_CONFIRM    -> ticket_confirm
    AWAITING_TICKET_DETAILS    -> collect_ticket_details
"""
from langgraph.graph import END, StateGraph

from app.graph import nodes
from app.graph.state import GraphState

_STATUS_TO_ENTRY_NODE = {
    "IDLE": "detect_intent",
    "DONE": "detect_intent",
    "IN_PROGRESS": "handle_confirmation",
    "AWAITING_TICKET_CONFIRM": "ticket_confirm",
    "AWAITING_TICKET_DETAILS": "collect_ticket_details",
}


def _route_entry(state: GraphState) -> str:
    status = state["session"].get("status", "IDLE")
    return _STATUS_TO_ENTRY_NODE.get(status, "detect_intent")


def _route_after_intent(state: GraphState) -> str:
    return "rag_search" if state.get("_intent") == "issue" else END


def build_graph():
    g = StateGraph(GraphState)

    g.add_node("detect_intent", nodes.detect_intent_node)
    g.add_node("rag_search", nodes.rag_search_node)
    g.add_node("handle_confirmation", nodes.handle_confirmation_node)
    g.add_node("ticket_confirm", nodes.ticket_confirm_node)
    g.add_node("collect_ticket_details", nodes.collect_ticket_details_node)

    g.set_conditional_entry_point(
        _route_entry,
        {
            "detect_intent": "detect_intent",
            "handle_confirmation": "handle_confirmation",
            "ticket_confirm": "ticket_confirm",
            "collect_ticket_details": "collect_ticket_details",
        },
    )

    g.add_conditional_edges(
        "detect_intent",
        _route_after_intent,
        {"rag_search": "rag_search", END: END},
    )
    g.add_edge("rag_search", END)
    g.add_edge("handle_confirmation", END)
    g.add_edge("ticket_confirm", END)
    g.add_edge("collect_ticket_details", END)

    return g.compile()


_compiled = None


def get_graph():
    global _compiled
    if _compiled is None:
        _compiled = build_graph()
    return _compiled
