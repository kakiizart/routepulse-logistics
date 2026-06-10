"""Dispatcher WebSocket endpoints.

`/api/v1/ws/dispatch/live-tracking` pushes `driver_location_updated` events to
connected dispatchers. On connect the client receives a `fleet_snapshot` so the
dashboard renders without waiting for the first ping; afterwards events arrive
as drivers post locations (fanned out via Redis pub/sub when available, or
directly in-process otherwise). The server sends a `heartbeat` after 30 s of
silence and answers a literal `ping` text frame with `pong`.
"""

import asyncio
from datetime import UTC, datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services import tracking as tracking_service
from app.websocket import manager

router = APIRouter(prefix="/ws")

_HEARTBEAT_SECONDS = 30


@router.websocket("/dispatch/live-tracking")
async def dispatch_live_tracking(websocket: WebSocket) -> None:
    await manager.connect(websocket)
    try:
        fleet = await tracking_service.fleet_status()
        await websocket.send_json(
            {
                "event": "fleet_snapshot",
                "fleet": [f.model_dump(mode="json", by_alias=True) for f in fleet],
            }
        )
        while True:
            try:
                message = await asyncio.wait_for(
                    websocket.receive_text(), timeout=_HEARTBEAT_SECONDS
                )
            except TimeoutError:
                await websocket.send_json(
                    {"event": "heartbeat", "at": datetime.now(tz=UTC).isoformat()}
                )
                continue
            if message == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(websocket)
