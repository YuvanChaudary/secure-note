"""Feature extraction utilities for login event modeling."""

from typing import Any, Dict, List


def extract_features(event: Dict[str, Any]) -> List[int]:
    """
    Convert a login event dictionary into an ordered feature vector.

    Expected input keys:
    - wrong_password_count: int
    - forgot_password_count: int
    - hour: int

    Output format:
    [wrong_password_count, forgot_password_count, hour]
    """
    wrong_password_count = int(event.get("wrong_password_count", 0))
    forgot_password_count = int(event.get("forgot_password_count", 0))
    hour = int(event.get("hour", 0))

    return [wrong_password_count, forgot_password_count, hour]
