from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api import auth, demo, notes, security, websocket, ws
from app.middleware import RateLimitingMiddleware, SecurityHeadersMiddleware
from app.utils.rate_limiter import rate_limiter
from database import db
import logging
import time
from contextlib import asynccontextmanager

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="SecureNote API",
    description="Zero-knowledge encrypted notes with AI threat detection",
    version="1.0.0"
)

@app.on_event("startup")
async def startup_event():
    logger.info("=" * 60)
    logger.info("SecureNote Backend Starting")
    logger.info("=" * 60)
    logger.info("Initializing database...")
    await db.init_db()
    logger.info("Database initialized successfully")
    logger.info("FastAPI application ready")
    logger.info("=" * 60)

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("SecureNote Backend shutting down")

# Add CORS middleware FIRST (must be before other middleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add rate limiting middleware (10 req/min per IP for auth endpoints)
# Path-based rate limiting configuration
RATE_LIMIT_CONFIG = {
    "/auth/login": (10, 60),      # 10 requests per 60 seconds
    "/auth/register": (10, 60),   # 10 requests per 60 seconds
}
app.add_middleware(RateLimitingMiddleware, limits=RATE_LIMIT_CONFIG)

# Add security headers middleware (last, so it wraps everything)
app.add_middleware(SecurityHeadersMiddleware)

# Custom middleware for request tracking
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log HTTP requests with timing."""
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    logger.info(
        f"{request.method} {request.url.path} - "
        f"Status: {response.status_code} - Time: {process_time:.3f}s"
    )
    
    return response

# Rate limiting error handler
@app.exception_handler(status.HTTP_429_TOO_MANY_REQUESTS)
async def rate_limit_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Rate limit exceeded. Please try again later."}
    )

# Health check endpoint
@app.get("/health", tags=["health"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "service": "SecureNote",
        "version": "1.0.0"
    }

# Root endpoint
@app.get("/", tags=["root"])
async def root():
    """Root endpoint."""
    return {
        "message": "SecureNote API - Zero-Knowledge Encrypted Notes",
        "docs": "/docs",
        "version": "1.0.0"
    }

# Include routers
app.include_router(auth.router)
app.include_router(demo.router)
app.include_router(notes.router)
app.include_router(security.router)
app.include_router(websocket.router)
app.include_router(ws.router)

# Global exception handler
@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Handle uncaught exceptions."""
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
