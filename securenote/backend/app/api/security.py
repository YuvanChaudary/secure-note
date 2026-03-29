from fastapi import APIRouter, HTTPException, status, Request
from datetime import datetime
from app.services.anomaly import analyze_access_pattern
from app.services.decision import decide_action, should_trigger_mfa
from app.services.fallback_handlers import safe_ai_analyze, safe_db_call
from app.utils.helpers import get_user_from_token
from database import db

router = APIRouter(prefix="/security", tags=["security"])

def get_current_user_from_request(req: Request):
    """Extract user ID from JWT token in request."""
    auth_header = req.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization token"
        )
    
    token = auth_header.split(" ")[1]
    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    
    return user_info[0]

@router.post("/analyze-login", response_model=dict)
async def analyze_login_security(req: Request, data: dict):
    """
    Analyze login event for anomalies.
    
    Request body:
    {
        "username": "user",
        "wrong_password_count": int,
        "forgot_password_count": int
    }
    """
    user_id = get_current_user_from_request(req)
    
    event = {
        "wrong_password_count": data.get("wrong_password_count", 0),
        "forgot_password_count": data.get("forgot_password_count", 0),
        "hour": datetime.utcnow().hour,
    }

    # AI analysis with safe fallback when model fails.
    result = safe_ai_analyze(event)
    
    # Make security decision
    decision = decide_action(result["risk_level"])
    
    # Log security alert if anomaly detected
    if result["is_anomaly"]:
        safe_db_call(
            lambda: db.create_security_alert(
                user_id,
                "anomaly_login",
                result["risk_level"],
                f"Suspicious login detected - score: {result['score']}",
            ),
            default=None,
            op_name="create_security_alert",
        )
    
    return {
        "score": result["score"],
        "is_anomaly": result["is_anomaly"],
        "risk_level": result["risk_level"],
        "action": decision["action"],
        "message": decision["message"]
    }

@router.get("/alerts", response_model=dict)
async def get_security_alerts(req: Request):
    """Get security alerts for current user."""
    user_id = get_current_user_from_request(req)
    
    alerts = safe_db_call(
        lambda: db.get_user_security_alerts(user_id, limit=20),
        default=[],
        op_name="get_user_security_alerts",
    )
    
    alert_list = []
    for alert in alerts:
        alert_list.append({
            "id": alert["id"],
            "type": alert["alert_type"],
            "risk_level": alert["risk_level"],
            "message": alert["message"],
            "created_at": alert["created_at"]
        })
    
    return {
        "alerts": alert_list,
        "count": len(alert_list)
    }

@router.get("/alerts/{alert_id}", response_model=dict)
async def get_alert_details(req: Request, alert_id: int):
    """Get specific alert details."""
    user_id = get_current_user_from_request(req)
    alerts = safe_db_call(
        lambda: db.get_user_security_alerts(user_id, limit=100),
        default=[],
        op_name="get_alert_details",
    )
    
    for alert in alerts:
        if alert["id"] == alert_id:
            return {
                "id": alert["id"],
                "type": alert["alert_type"],
                "risk_level": alert["risk_level"],
                "message": alert["message"],
                "created_at": alert["created_at"]
            }
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Alert not found"
    )
