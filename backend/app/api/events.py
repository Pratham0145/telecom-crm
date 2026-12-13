"""
In-process pub/sub for Server-Sent Events. Every browser tab that opens
GET /api/events/stream gets its own asyncio.Queue subscribed here; any
part of the app (a ticket being created by the graph, a status change,
etc.) calls broadcast() and every open tab receives it instantly.

For a multi-worker deployment, swap this for Redis Pub/Sub (SUBSCRIBE /
PUBLISH) so events fan out across processes — the broadcast()/event_stream()
call sites elsewhere in the app wouldn't need to change.
"""
import asyncio
import json
import time

_subscribers: dict[asyncio.Queue, asyncio.AbstractEventLoop] = {}


def broadcast(event: dict) -> None:
    payload = {**event, "at": int(time.time() * 1000)}
    for q, loop in list(_subscribers.items()):
        if loop.is_closed():
            _subscribers.pop(q, None)
            continue
        # Ticket creation can run in a worker thread. An asyncio.Queue must
        # only be touched on the event loop that owns it.
        loop.call_soon_threadsafe(q.put_nowait, payload)


async def event_stream():
    q: asyncio.Queue = asyncio.Queue()
    _subscribers[q] = asyncio.get_running_loop()
    try:
        yield f"data: {json.dumps({'type': 'connected'})}\n\n"
        while True:
            try:
                event = await asyncio.wait_for(q.get(), timeout=15)
            except asyncio.TimeoutError:
                yield ": heartbeat\n\n"
            else:
                yield f"data: {json.dumps(event)}\n\n"
    finally:
        _subscribers.pop(q, None)
