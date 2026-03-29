from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from app.utils.helpers import get_user_from_token
import json
from datetime import datetime

router = APIRouter(prefix="/ws", tags=["websocket"])

# Store active WebSocket connections per user
active_connections: dict = {}

@router.websocket("/alerts/{token}")
async def websocket_endpoint(websocket: WebSocket, token: str):
    """
    WebSocket endpoint for real-time security alerts.
    Client connects with JWT token to receive live threat notifications.
    """
    # Verify token
    user_info = get_user_from_token(token)
    if not user_info:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    user_id = user_info[0]
    
    await websocket.accept()
    
    # Store connection
    if user_id not in active_connections:
        active_connections[user_id] = []
    active_connections[user_id].append(websocket)
    
    try:
        # Keep connection alive
        while True:
            data = await websocket.receive_text()
            
            # Echo/acknowledge messages
            await websocket.send_text(
                json.dumps({
                    "type": "ack",
                    "timestamp": datetime.utcnow().isoformat()
                })
            )
    
    except WebSocketDisconnect:
        active_connections[user_id].remove(websocket)
        if not active_connections[user_id]:
            del active_connections[user_id]

async def broadcast_alert(user_id: int, alert: dict):
    """
    Broadcast alert to all connected WebSockets for a user.
    Called from background tasks when security events occur.
    """
    if user_id in active_connections:
        for websocket in active_connections[user_id]:
            try:
                await websocket.send_text(json.dumps({
                    "type": "alert",
                    "alert": alert,
                    "timestamp": datetime.utcnow().isoformat()
                }))
            except Exception:
                pass  # Connection may have closed
