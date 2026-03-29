from datetime import datetime, timedelta
from collections import defaultdict
from functools import wraps

class RateLimiter:
    """
    In-memory rate limiter using token bucket algorithm.
    Time complexity: O(1) for rate limit check
    Space complexity: O(n) where n is number of tracked IPs
    """
    
    def __init__(self):
        self.requests = defaultdict(list)
    
    def is_allowed(self, key: str, limit: int, window_seconds: int) -> bool:
        """
        Check if request is allowed under rate limit.
        
        Args:
            key: Identifier (IP, username, etc.)
            limit: Max requests in window
            window_seconds: Time window in seconds
        
        Returns: True if allowed, False if rate limited
        """
        now = datetime.utcnow()
        cutoff = now - timedelta(seconds=window_seconds)
        
        # Remove old requests outside window
        self.requests[key] = [
            req_time for req_time in self.requests[key]
            if req_time > cutoff
        ]
        
        # Check limit
        if len(self.requests[key]) < limit:
            self.requests[key].append(now)
            return True
        
        return False
    
    def cleanup(self):
        """Cleanup old entries (run periodically)."""
        now = datetime.utcnow()
        cutoff = now - timedelta(hours=1)
        
        keys_to_delete = []
        for key, requests in self.requests.items():
            self.requests[key] = [req for req in requests if req > cutoff]
            if not self.requests[key]:
                keys_to_delete.append(key)
        
        for key in keys_to_delete:
            del self.requests[key]

# Global rate limiter instance
rate_limiter = RateLimiter()

# Rate limit configurations
LIMITS = {
    "login": (5, 60),          # 5 per minute
    "register": (3, 60),       # 3 per minute
    "notes": (20, 60),         # 20 per minute
}

def check_rate_limit(limit_key: str, identifier: str) -> bool:
    """
    Check if request is rate limited.
    
    Args:
        limit_key: Key in LIMITS dict
        identifier: IP address or username
    
    Returns: True if allowed, False if limited
    """
    if limit_key not in LIMITS:
        return True
    
    limit, window = LIMITS[limit_key]
    return rate_limiter.is_allowed(identifier, limit, window)
