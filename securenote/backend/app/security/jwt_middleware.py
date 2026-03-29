"""JWT authentication middleware and request user accessor."""

from __future__ import annotations

from typing import Iterable, Optional

from fastapi import HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.security.auth_utils import extract_token_from_header, verify_access_token


class JWTMiddleware(BaseHTTPMiddleware):
    """
    Middleware that enforces JWT auth on selected path prefixes.

    - Extracts bearer token from Authorization header
    - Verifies JWT signature and expiry
    - Attaches user info to request.state.user
    """

    def __init__(
        self,
        app,
        protected_prefixes: Optional[Iterable[str]] = None,
    ):
        super().__init__(app)
        self.protected_prefixes = tuple(protected_prefixes or ("/notes",))

    async def dispatch(self, request: Request, call_next):
        if self._is_protected_path(request.url.path):
            auth_header = request.headers.get("Authorization")
            token = extract_token_from_header(auth_header)
            if not token:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Missing or invalid authorization token"},
                )

            payload = verify_access_token(token)
            if not payload:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Invalid or expired token"},
                )

            # Attach authenticated user context for downstream handlers.
            request.state.user = {
                "id": int(payload.get("sub")) if payload.get("sub") is not None else None,
                "username": payload.get("username"),
                "claims": payload,
            }

            if request.state.user["id"] is None:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Invalid token subject"},
                )

        return await call_next(request)

    def _is_protected_path(self, path: str) -> bool:
        return any(path == prefix or path.startswith(prefix + "/") for prefix in self.protected_prefixes)


def get_current_user(request: Request) -> dict:
    """
    Return authenticated user attached by JWTMiddleware.

    Raises 401 if middleware was not applied or user is unauthenticated.
    """
    user = getattr(request.state, "user", None)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    return user
