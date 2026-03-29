"""Rule-based fallback anomaly detection service."""

from typing import Any, Dict


def fallback_detect(event: Dict[str, Any]) -> str:
    """
    Determine risk level using deterministic fallback rules.

    Rules:
    - wrong_pw > 3 -> HIGH
    - forgot_pw > 2 -> HIGH
    - otherwise -> LOW
    """
    wrong_pw = int(event.get("wrong_pw", 0))
    forgot_pw = int(event.get("forgot_pw", 0))

    if wrong_pw > 3:
        return "HIGH"

    if forgot_pw > 2:
        return "HIGH"

    return "LOW"
