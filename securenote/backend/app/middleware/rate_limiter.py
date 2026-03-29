"""Rate limiting middleware for SecureNote."""

import time
import logging
from datetime import datetime, timedelta
from collections import defaultdict
from typing import Dict, List, Tuple
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

logger = logging.getLogger(__name__)


class RateLimitingMiddleware(BaseHTTPMiddleware):
    """
    In-memory rate limiting middleware using sliding window algorithm.
    
    - Tracks requests per IP address
    - Resets tracking every minute
    - Time Complexity: O(1) per request
    - Space Complexity: O(n) where n = number of unique IPs
    """
    
    def __init__(self, app, limits: Dict[str, Tuple[int, int]], cleanup_interval: int = 300):
        """
        Initialize rate limiting middleware.
        
        Args:
            app: FastAPI app instance
            limits: Dict of {path_pattern: (max_requests, window_seconds)}
                    Example: {"/auth/login": (10, 60), "/auth/register": (10, 60)}
            cleanup_interval: Cleanup old entries every N seconds (default 5 min)
        """
        super().__init__(app)
        self.limits = limits
        self.request_history: Dict[str, List[float]] = defaultdict(list)
        self.cleanup_interval = cleanup_interval
        self.last_cleanup = time.time()
    
    async def dispatch(self, request: Request, call_next):
        """Process request through rate limiting."""
        # Get client IP
        client_ip = request.client.host if request.client else "unknown"
        
        # Check if path should be rate limited
        should_limit = False
        limit_config = None
        
        for path_pattern, config in self.limits.items():
            if request.url.path == path_pattern:
                should_limit = True
                limit_config = config
                break
        
        # Apply rate limiting if configured for this path
        if should_limit and limit_config:
            max_requests, window_seconds = limit_config
            
            if not self._is_allowed(client_ip, max_requests, window_seconds):
                logger.warning(
                    f"Rate limit exceeded for IP {client_ip} on {request.url.path}"
                )
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Rate limit exceeded. Maximum {} requests per {} seconds.".format(
                            max_requests, window_seconds
                        )
                    }
                )
        
        # Periodic cleanup of old entries
        if time.time() - self.last_cleanup > self.cleanup_interval:
            self._cleanup_old_entries()
            self.last_cleanup = time.time()
        
        # Process request
        response = await call_next(request)
        
        # Add rate limit info headers
        if should_limit and limit_config:
            max_requests, window_seconds = limit_config
            remaining = self._get_remaining_requests(client_ip, max_requests, window_seconds)
            response.headers["X-RateLimit-Limit"] = str(max_requests)
            response.headers["X-RateLimit-Remaining"] = str(max(0, remaining - 1))
            response.headers["X-RateLimit-Reset"] = str(
                int(time.time()) + window_seconds
            )
        
        return response
    
    def _is_allowed(self, key: str, max_requests: int, window_seconds: int) -> bool:
        """
        Check if request is allowed under rate limit.
        Uses sliding window algorithm: O(1) average, O(n) worst case (n = requests in window)
        """
        now = time.time()
        cutoff = now - window_seconds
        
        # Remove requests outside the window
        self.request_history[key] = [
            req_time for req_time in self.request_history[key]
            if req_time > cutoff
        ]
        
        # Check if we're under the limit
        if len(self.request_history[key]) < max_requests:
            self.request_history[key].append(now)
            return True
        
        return False
    
    def _get_remaining_requests(self, key: str, max_requests: int, window_seconds: int) -> int:
        """Get remaining requests for a key in current window."""
        now = time.time()
        cutoff = now - window_seconds
        
        valid_requests = [
            req_time for req_time in self.request_history[key]
            if req_time > cutoff
        ]
        
        return max_requests - len(valid_requests)
    
    def _cleanup_old_entries(self) -> None:
        """
        Cleanup old entries from tracking.
        Removes IPs with no recent requests (older than 1 hour).
        """
        now = time.time()
        cutoff = now - 3600  # 1 hour
        
        keys_to_delete = []
        for key, requests in self.request_history.items():
            # Keep only recent requests
            recent = [req for req in requests if req > cutoff]
            
            if recent:
                self.request_history[key] = recent
            else:
                keys_to_delete.append(key)
        
        # Delete empty entries
        for key in keys_to_delete:
            del self.request_history[key]
        
        if keys_to_delete:
            logger.debug(f"Cleaned up rate limit tracking for {len(keys_to_delete)} IPs")
