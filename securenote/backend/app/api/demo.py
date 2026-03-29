from datetime import datetime

from fastapi import APIRouter

router = APIRouter(prefix="/demo", tags=["demo"])


@router.get("/threat", response_model=dict)
async def demo_threat():
    """Return mock threat payload for demos and presentations."""
    return {
        "event": "threat_detected",
        "risk": "HIGH",
        "source": "demo",
        "score": 0.92,
        "timestamp": datetime.utcnow().isoformat(),
        "action": "mfa",
    }


@router.get("/notes", response_model=dict)
async def demo_notes():
    """Return mock encrypted notes payload for demos and presentations."""
    return {
        "notes": [
            {
                "id": 101,
                "title_cipher": "QkFTRTY0X1RJVExFX0NPREVEXzE=",
                "body_cipher": "QkFTRTY0X0JPRFlfQ09ERURfMQ==",
            },
            {
                "id": 102,
                "title_cipher": "QkFTRTY0X1RJVExFX0NPREVEXzI=",
                "body_cipher": "QkFTRTY0X0JPRFlfQ09ERURfMg==",
            },
        ],
        "count": 2,
        "source": "demo",
    }
