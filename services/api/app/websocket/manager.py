"""Dispatcher WebSocket fanout.

`ConnectionManager` tracks connected dispatcher sockets in this process and
broadcasts tracking events to all of them. With Redis available, publishes go
through the `routepulse:tracking:events` pub/sub channel and
`run_tracking_listener` (one task per API process) forwards them here, so
fanout works across multiple API workers. Without Redis, the tracking service
broadcasts directly to this manager — single-process, demo-grade, but live.
"""

import asyncio
import contextlib
import json
import logging
from typing import Any

from fastapi import WebSocket

from app.db.redis import redis_client

logger = logging.getLogger(__name__)

TRACKING_CHANNEL = "routepulse:tracking:events"


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: set[WebSocket] = set()

    @property
    def active_count(self) -> int:
        return len(self._connections)

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections.add(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        self._connections.discard(websocket)

    async def broadcast_json(self, payload: dict[str, Any]) -> None:
        await self.broadcast_text(json.dumps(payload))

    async def broadcast_text(self, message: str) -> None:
        for websocket in list(self._connections):
            try:
                await websocket.send_text(message)
            except Exception:  # noqa: BLE001 — a dead socket must not break the rest
                self.disconnect(websocket)


manager = ConnectionManager()


async def publish_tracking_event(payload: dict[str, Any]) -> None:
    """Fan a tracking event out to dispatchers.

    Redis path: publish to the channel; every API process's listener delivers
    to its local sockets. Fallback path: deliver to this process directly.
    """
    if redis_client.available:
        try:
            await redis_client.client.publish(TRACKING_CHANNEL, json.dumps(payload))
            return
        except Exception:  # noqa: BLE001 — degrade to local fanout
            logger.warning("Redis publish failed — falling back to local fanout.")
    await manager.broadcast_json(payload)


async def run_tracking_listener() -> None:
    """Forward Redis pub/sub tracking events to this process's sockets.

    Started from the app lifespan when Redis is connected; cancelled on shutdown.
    """
    pubsub = redis_client.client.pubsub()
    await pubsub.subscribe(TRACKING_CHANNEL)
    logger.info("Tracking pub/sub listener subscribed to %s.", TRACKING_CHANNEL)
    try:
        async for message in pubsub.listen():
            if message["type"] == "message":
                await manager.broadcast_text(message["data"])
    except asyncio.CancelledError:
        with contextlib.suppress(Exception):
            await pubsub.unsubscribe(TRACKING_CHANNEL)
            # redis-py ships PubSub.aclose without annotations; the call is
            # await-able and returns None at runtime.
            await pubsub.aclose()  # type: ignore[no-untyped-call]
        raise
    except Exception:  # noqa: BLE001 — listener death should not kill the app
        logger.exception("Tracking pub/sub listener stopped unexpectedly.")
