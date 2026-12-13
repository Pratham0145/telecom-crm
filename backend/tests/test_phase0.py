import unittest
from unittest.mock import Mock, patch

from fastapi import HTTPException
from pydantic import ValidationError

from app import main
from app.api import events
from app.graph import nodes
from app.rag import redis_store


class PhaseZeroTests(unittest.TestCase):
    def test_unknown_ticket_returns_404(self):
        with patch.object(main.tickets_store, "get_ticket", return_value=None):
            with self.assertRaises(HTTPException) as error:
                main.get_ticket("TCK-9999")
        self.assertEqual(error.exception.status_code, 404)

    def test_invalid_status_returns_422(self):
        with self.assertRaises(ValidationError):
            main.StatusUpdate(status="invalid")

    def test_ticket_confirmation_does_not_match_create_inside_a_no(self):
        state = {
            "user_message": "no, don't create a ticket",
            "session": {"status": "AWAITING_TICKET_CONFIRM", "history": []},
        }
        result = nodes.ticket_confirm_node(state)
        self.assertEqual(result["session"]["status"], "IDLE")
        self.assertNotIn("ticket_draft", result["session"])

    def test_ticket_confirmation_accepts_the_explicit_quick_reply(self):
        state = {
            "user_message": "Create Ticket",
            "session": {"status": "AWAITING_TICKET_CONFIRM", "history": []},
        }
        result = nodes.ticket_confirm_node(state)
        self.assertEqual(result["session"]["status"], "AWAITING_TICKET_DETAILS")

    def test_new_issue_clears_prior_ticket_state(self):
        state = {
            "user_message": "my network is not working",
            "session": {"history": [], "ticket_id": "TCK-1043", "resolved": True, "status": "IDLE"},
        }
        with patch.object(nodes, "classify_intent", return_value="issue"):
            result = nodes.detect_intent_node(state)
        self.assertIsNone(result["session"]["ticket_id"])
        self.assertFalse(result["session"]["resolved"])

    def test_empty_sop_index_is_seeded(self):
        client = Mock()
        client.scan_iter.return_value = iter(())
        with patch.object(redis_store, "ensure_index"), patch.object(
            redis_store, "get_client", return_value=client
        ), patch.object(redis_store, "ingest_sops") as ingest:
            redis_store.ensure_sops_ingested()
        ingest.assert_called_once_with("data/sops.json")

    def test_broadcast_schedules_delivery_on_the_subscriber_loop(self):
        queue, loop = Mock(), Mock()
        loop.is_closed.return_value = False
        original_subscribers = events._subscribers
        events._subscribers = {queue: loop}
        try:
            events.broadcast({"type": "test"})
        finally:
            events._subscribers = original_subscribers
        loop.call_soon_threadsafe.assert_called_once()
        self.assertIs(loop.call_soon_threadsafe.call_args.args[0], queue.put_nowait)

    def test_sse_has_no_buffering_headers(self):
        coroutine = main.stream_events()
        with self.assertRaises(StopIteration) as complete:
            coroutine.send(None)
        response = complete.exception.value
        self.assertEqual(response.headers["cache-control"], "no-cache")
        self.assertEqual(response.headers["x-accel-buffering"], "no")


if __name__ == "__main__":
    unittest.main()
