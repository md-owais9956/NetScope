"""``/ws/live``: the single real-time channel to the dashboard.

Milestone 1 implements the connection lifecycle only: origin check, ``hello``,
periodic ``heartbeat`` and ``ping``/``pong``. Aggregated traffic events
(``stats``, ``packets``, ``alert``) are added in Milestones 3-6 on the same
channel. The server never forwards the raw packet stream.

Server → client messages::

    {"type": "hello", "protocol": 1, "api_version": "0.1.0", "server_time": "...", "heartbeat_seconds": 5.0}
    {"type": "heartbeat", "server_time": "..."}
    {"type": "pong", "server_time": "..."}
    {"type": "error", "code": "invalid_json" | "unsupported_message" | "binary_not_supported", "message": "..."}

Client → server messages::

    {"type": "ping"}
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import UTC, datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status

from app.core.config import API_VERSION

log = logging.getLogger("netscope.ws")

router = APIRouter()

WS_PROTOCOL_VERSION = 1


def _now() -> str:
    return datetime.now(UTC).isoformat()


@router.websocket("/ws/live")
async def live(websocket: WebSocket) -> None:
    settings = websocket.app.state.settings

    # Browsers do not apply CORS to WebSockets, so check Origin explicitly to
    # stop other websites from opening a socket to this local API.
    origin = websocket.headers.get("origin")
    if origin is not None and origin not in settings.cors_origins:
        log.warning("rejected websocket from origin %r", origin)
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.accept()
    await websocket.send_json(
        {
            "type": "hello",
            "protocol": WS_PROTOCOL_VERSION,
            "api_version": API_VERSION,
            "server_time": _now(),
            "heartbeat_seconds": settings.ws_heartbeat_seconds,
        }
    )

    async def heartbeat() -> None:
        while True:
            await asyncio.sleep(settings.ws_heartbeat_seconds)
            await websocket.send_json({"type": "heartbeat", "server_time": _now()})

    hb_task = asyncio.create_task(heartbeat())
    try:
        while True:
            # receive() instead of receive_text(): receive_text() raises
            # KeyError('text') on a binary frame (audit P2-2).
            frame = await websocket.receive()
            if frame["type"] == "websocket.disconnect":
                return
            raw = frame.get("text")
            if raw is None:
                await websocket.send_json(
                    {"type": "error", "code": "binary_not_supported", "message": "Send JSON text frames only."}
                )
                continue
            if len(raw) > settings.ws_max_message_bytes:
                await websocket.close(code=status.WS_1009_MESSAGE_TOO_BIG)
                return
            try:
                message = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json(
                    {"type": "error", "code": "invalid_json", "message": "Message is not valid JSON."}
                )
                continue
            if isinstance(message, dict) and message.get("type") == "ping":
                await websocket.send_json({"type": "pong", "server_time": _now()})
            else:
                await websocket.send_json(
                    {"type": "error", "code": "unsupported_message", "message": "Supported client messages: ping."}
                )
    except WebSocketDisconnect:
        pass
    finally:
        hb_task.cancel()
        try:
            await hb_task
        except (asyncio.CancelledError, WebSocketDisconnect, RuntimeError):
            # RuntimeError: a heartbeat raced with the socket closing.
            pass
