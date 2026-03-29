import os
import sqlite3
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base class for SQLAlchemy ORM models."""


DB_PATH = os.getenv("DB_PATH", "securenote.db")
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite+aiosqlite:///{DB_PATH}")

# Async SQLAlchemy engine for FastAPI async endpoints.
engine = create_async_engine(DATABASE_URL, future=True, echo=False)
AsyncSessionLocal = async_sessionmaker(bind=engine, expire_on_commit=False, class_=AsyncSession)


def _get_sqlite_conn() -> sqlite3.Connection:
    """Return sqlite connection with dict-like row access."""
    db_dir = os.path.dirname(DB_PATH)
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_sync_tables() -> None:
    """Create sync tables used by auth/security helper functions."""
    with _get_sqlite_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                security_question TEXT,
                answer_hash TEXT,
                mfa_enabled INTEGER NOT NULL DEFAULT 0,
                mfa_secret TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS login_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                ip_address TEXT,
                succeeded INTEGER NOT NULL,
                attempt_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS security_alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                alert_type TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_keys (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE,
                encrypted_master_key TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.commit()


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async SQLAlchemy session."""
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    """Create all ORM tables if they do not exist."""
    # Import models so SQLAlchemy metadata is populated before create_all.
    from app.models.note import Note  # noqa: F401
    from app.models.user import User  # noqa: F401

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Keep compatibility with synchronous helper functions used by auth/security APIs.
    _ensure_sync_tables()


def get_user_by_username(username: str) -> dict | None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE username = ?",
            (username,),
        ).fetchone()
    return dict(row) if row else None


def get_user_by_id(user_id: int) -> dict | None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    return dict(row) if row else None


def get_user_by_email(email: str) -> dict | None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    return dict(row) if row else None

def update_user_password(user_id: int, password_hash: str) -> None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (password_hash, user_id))
        conn.commit()

def create_user(username: str, email: str, password_hash: str, salt: str, security_question: str = None, answer_hash: str = None) -> int:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO users (username, email, password_hash, salt, mfa_enabled, security_question, answer_hash)
            VALUES (?, ?, ?, ?, 0, ?, ?)
            """,
            (username, email, password_hash, salt, security_question, answer_hash),
        )
        conn.commit()
        return int(cur.lastrowid)


def set_mfa_secret(user_id: int, secret: str) -> None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        conn.execute(
            """
            UPDATE users
            SET mfa_secret = ?, mfa_enabled = 1
            WHERE id = ?
            """,
            (secret, user_id),
        )
        conn.commit()


def log_login_attempt(username: str, ip_address: str, succeeded: bool) -> None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        conn.execute(
            """
            INSERT INTO login_attempts (username, ip_address, succeeded)
            VALUES (?, ?, ?)
            """,
            (username, ip_address, 1 if succeeded else 0),
        )
        conn.commit()


def get_login_attempts(username: str, order: str = "desc") -> list:
    _ensure_sync_tables()
    order_clause = "DESC" if order.lower() == "desc" else "ASC"
    with _get_sqlite_conn() as conn:
        rows = conn.execute(
            f"SELECT id, username, ip_address, succeeded, attempt_time FROM login_attempts WHERE username = ? ORDER BY attempt_time {order_clause}",
            (username,)
        ).fetchall()
        return [dict(row) for row in rows]


def create_security_alert(
    user_id: int,
    alert_type: str,
    risk_level: str,
    message: str,
) -> int:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO security_alerts (user_id, alert_type, risk_level, message)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, alert_type, risk_level, message),
        )
        conn.commit()
        return int(cur.lastrowid)


def get_user_security_alerts(user_id: int, limit: int = 20) -> list[dict]:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, alert_type, risk_level, message, created_at
            FROM security_alerts
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()
    return [dict(row) for row in rows]
def toggle_user_mfa(user_id: int, enabled: bool) -> None: 
    _ensure_sync_tables() 
    with _get_sqlite_conn() as conn: 
        conn.execute("UPDATE users SET mfa_enabled = ? WHERE id = ?", (1 if enabled else 0, user_id)) 
        conn.commit() 

def set_user_key(user_id: int, encrypted_master_key: str) -> None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        conn.execute(
            """
            INSERT INTO user_keys (user_id, encrypted_master_key)
            VALUES (?, ?)
            ON CONFLICT(user_id) DO UPDATE SET encrypted_master_key=excluded.encrypted_master_key
            """,
            (user_id, encrypted_master_key)
        )
        conn.commit()


def get_user_key(user_id: int) -> dict | None:
    _ensure_sync_tables()
    with _get_sqlite_conn() as conn:
        row = conn.execute(
            "SELECT * FROM user_keys WHERE user_id = ?",
            (user_id,)
        ).fetchone()
    return dict(row) if row else None