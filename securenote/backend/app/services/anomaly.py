from datetime import datetime
import math

def analyze_login(wrong_password_count: int, forgot_password_count: int, hour: int) -> dict:
    """
    Anomaly detection for login events.
    Time complexity: O(1)
    Space complexity: O(1)
    
    Input: [wrong_password_count, forgot_password_count, hour]
    Output: {"score": float, "is_anomaly": bool, "risk_level": "LOW"|"MEDIUM"|"HIGH"}
    """
    
    # Baseline thresholds
    wrong_pwd_threshold = 3
    forgot_pwd_threshold = 2
    
    # Suspicious hours (2 AM - 5 AM)
    suspicious_hours = [2, 3, 4, 5]
    
    score = 0.0
    
    # Feature 1: Wrong password attempts
    if wrong_password_count > wrong_pwd_threshold:
        penalty = min(wrong_password_count - wrong_pwd_threshold, 5) * 0.15
        score += penalty
    
    # Feature 2: Forgot password attempts
    if forgot_password_count > forgot_pwd_threshold:
        penalty = min(forgot_password_count - forgot_pwd_threshold, 3) * 0.1
        score += penalty
    
    # Feature 3: Hour of day
    if hour in suspicious_hours:
        score += 0.2
    elif hour < 6 or hour > 23:
        score += 0.1
    
    # Cumulative risk calculation
    is_anomaly = score > 0.3
    
    if score >= 0.7:
        risk_level = "HIGH"
    elif score >= 0.4:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"
    
    return {
        "score": round(score, 3),
        "is_anomaly": is_anomaly,
        "risk_level": risk_level
    }

def analyze_access_pattern(prev_ip: str, current_ip: str, time_since_last_login_hours: float) -> dict:
    """
    Detect suspicious access pattern changes.
    """
    score = 0.0
    
    # IP change detection
    if prev_ip and prev_ip != current_ip:
        score += 0.3
    
    # Suspicious rapid login from different IPs
    if time_since_last_login_hours < 0.5 and prev_ip and prev_ip != current_ip:
        score += 0.4
    
    is_anomaly = score > 0.3
    
    if score >= 0.6:
        risk_level = "HIGH"
    elif score >= 0.3:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"
    
    return {
        "score": round(score, 3),
        "is_anomaly": is_anomaly,
        "risk_level": risk_level
    }
