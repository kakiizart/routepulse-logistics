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

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.core.auth import resolve_principal_from_token
from app.schemas.enums import UserRole
from app.services import tracking as tracking_service
from app.websocket import manager

router = APIRouter(prefix="/ws")

_HEARTBEAT_SECONDS = 30


@router.websocket("/dispatch/live-tracking")
async def dispatch_live_tracking(
    websocket: WebSocket,
    token: str | None = Query(default=None),
) -> None:
    """Dispatcher live-tracking stream.

    Requires a valid bearer token passed as ?token=<jwt>.  Drivers are denied
    (dispatchers and admins only).  Fleet data is scoped to the principal's org.
    """
    try:
        principal = await resolve_principal_from_token(token)
    except Exception:
        await websocket.close(code=1008, reason="Authentication required.")
        return

    if principal.role == UserRole.DRIVER:
        await websocket.close(code=1008, reason="Dispatcher access required.")
        return

    await manager.connect(websocket)
    try:
        fleet = await tracking_service.fleet_status(principal.org_id)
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
