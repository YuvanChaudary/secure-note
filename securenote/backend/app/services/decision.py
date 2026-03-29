from typing import Dict, Literal


RiskLevel = Literal["LOW", "MEDIUM", "HIGH"]
ActionType = Literal["log", "alert", "mfa"]


def _action_for_risk(risk_level: RiskLevel) -> ActionType:
    """Map risk level to required action."""
    if risk_level == "HIGH":
        return "mfa"
    if risk_level == "MEDIUM":
        return "alert"
    return "log"


def decide_risk_level(is_anomaly: bool, score: float) -> RiskLevel:
    """
    Decide risk level from model output.

    Rules:
    - HIGH: anomaly and score >= 0.75
    - MEDIUM: anomaly and score < 0.75
    - LOW: not anomaly
    """
    if is_anomaly and score >= 0.75:
        return "HIGH"
    if is_anomaly:
        return "MEDIUM"
    return "LOW"


def build_decision(event: Dict[str, float | bool]) -> Dict[str, str]:
    """
    Build security decision from model event.

    Input:
    {
      "is_anomaly": bool,
      "score": float
    }

    Output:
    {
      "risk_level": "LOW|MEDIUM|HIGH",
      "action": "log|alert|mfa"
    }
    """
    is_anomaly = bool(event.get("is_anomaly", False))
    score = float(event.get("score", 0.0))

    risk_level = decide_risk_level(is_anomaly=is_anomaly, score=score)
    action = _action_for_risk(risk_level)

    return {
        "risk_level": risk_level,
        "action": action,
    }


def decide_action(risk_level: RiskLevel) -> Dict[str, str]:
    """Backward-compatible helper for existing API usage."""
    action = _action_for_risk(risk_level)
    return {
        "action": action,
        "message": f"Security action selected: {action}",
    }


def should_trigger_mfa(is_anomaly: bool, risk_level: str) -> bool:
    """Return True when risk requires MFA."""
    return is_anomaly and risk_level == "HIGH"


def should_block_login(risk_score: float, attempt_count: int) -> bool:
    """Optional hard block policy for repeated high-risk failures."""
    return attempt_count >= 5 and risk_score > 0.9
