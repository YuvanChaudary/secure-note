from datetime import datetime
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.fallback_handlers import safe_ws_send

router = APIRouter(tags=["ws"])

# Active client connections for security stream.
_connections: set[WebSocket] = set()


@router.websocket("/ws/security")
async def security_ws(websocket: WebSocket):
    """Accept security WebSocket connections and send JSON threat alerts."""
    await websocket.accept()
    _connections.add(websocket)

    # Send an initial alert payload so clients can verify stream format.
    payload = json.dumps(
        {
            "event": "threat_detected",
            "risk": "HIGH",
            "timestamp": datetime.utcnow().isoformat(),
        }
    )
    sent = await safe_ws_send(
        lambda: websocket.send_text(payload),
        context="security_ws_initial",
    )
    if not sent:
        _connections.discard(websocket)
        await websocket.close()
        return

    try:
        # Keep socket open; send an alert message when client pings.
        while True:
            await websocket.receive_text()
            response_payload = json.dumps(
                {
                    "event": "threat_detected",
                    "risk": "HIGH",
                    "timestamp": datetime.utcnow().isoformat(),
                }
            )
            sent = await safe_ws_send(
                lambda: websocket.send_text(response_payload),
                context="security_ws_loop",
            )
            if not sent:
                _connections.discard(websocket)
                break
    except WebSocketDisconnect:
        _connections.discard(websocket)


async def broadcast_security_alert(risk: str = "HIGH") -> None:
    """Broadcast a JSON security alert to all connected clients."""
    payload = json.dumps(
        {
            "event": "threat_detected",
            "risk": risk,
            "timestamp": datetime.utcnow().isoformat(),
        }
    )

    dead: list[WebSocket] = []
    for ws in _connections:
        sent = await safe_ws_send(
            lambda: ws.send_text(payload),
            context="broadcast_security_alert",
        )
        if not sent:
            dead.append(ws)

    for ws in dead:
        _connections.discard(ws)
