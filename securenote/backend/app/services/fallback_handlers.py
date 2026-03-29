"""Centralized reliability fallbacks for DB, WebSocket, and AI model failures."""

from __future__ import annotations

import logging
import os
from typing import Any, Awaitable, Callable, TypeVar

from app.services.fallback import fallback_detect
from app.services.feature_extractor import extract_features
from app.services.model import predict

logger = logging.getLogger(__name__)

T = TypeVar("T")


def _simulate_enabled(flag: str) -> bool:
    return os.getenv(flag, "0").lower() in {"1", "true", "yes", "on"}


def safe_db_call(operation: Callable[[], T], default: T, op_name: str) -> T:
    """
    Execute a DB operation with failure simulation and fallback default.

    Set SIMULATE_DB_DOWN=1 to simulate database outages.
    """
    try:
        if _simulate_enabled("SIMULATE_DB_DOWN"):
            raise RuntimeError("Simulated DB down")
        return operation()
    except Exception as exc:
        logger.exception("DB fallback activated for %s: %s", op_name, exc)
        return default


async def safe_ws_send(
    send_callable: Callable[[], Awaitable[Any]],
    context: str = "ws_send",
) -> bool:
    """
    Execute websocket send with disconnect simulation and safe failure behavior.

    Set SIMULATE_WS_DISCONNECT=1 to simulate websocket disconnects.
    """
    try:
        if _simulate_enabled("SIMULATE_WS_DISCONNECT"):
            raise ConnectionError("Simulated websocket disconnect")
        await send_callable()
        return True
    except Exception as exc:
        logger.warning("WebSocket fallback in %s: %s", context, exc)
        return False


def safe_ai_analyze(event: dict[str, Any]) -> dict[str, Any]:
    """
    Predict risk with model and fall back to rule-based safe defaults on failure.

    Set SIMULATE_AI_FAILURE=1 to force model failure and fallback execution.
    """
    try:
        if _simulate_enabled("SIMULATE_AI_FAILURE"):
            raise RuntimeError("Simulated AI model failure")

        features = extract_features(event)
        model_result = predict(features)
        risk_level = fallback_detect(
            {
                "wrong_pw": int(event.get("wrong_password_count", 0)),
                "forgot_pw": int(event.get("forgot_password_count", 0)),
            }
        )
        return {
            "score": float(model_result["score"]),
            "is_anomaly": bool(model_result["is_anomaly"]),
            "risk_level": risk_level,
            "source": "model",
        }
    except Exception as exc:
        logger.exception("AI fallback activated: %s", exc)
        risk_level = fallback_detect(
            {
                "wrong_pw": int(event.get("wrong_password_count", 0)),
                "forgot_pw": int(event.get("forgot_password_count", 0)),
            }
        )
        return {
            "score": 0.0,
            "is_anomaly": False,
            "risk_level": risk_level,
            "source": "fallback",
        }
