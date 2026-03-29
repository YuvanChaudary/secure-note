from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr
from sqlalchemy import DateTime, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.db import Base


class User(Base):
    """SQLAlchemy ORM model for application users."""

    __tablename__ = "users"
    __table_args__ = (
        Index("ix_users_username", "username"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    salt: Mapped[str] = mapped_column(String(255), nullable=False)
    security_question: Mapped[str] = mapped_column(String(255), nullable=True)
    answer_hash: Mapped[str] = mapped_column(String(255), nullable=True)
    mfa_enabled: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    mfa_secret: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    notes = relationship("Note", back_populates="user", cascade="all, delete-orphan")

class UserRegister(BaseModel):
    username: str
    email: str
    password: str
    security_question: str
    security_answer: str

class ForgotPasswordRequest(BaseModel):
    email: str

class ForgotPasswordVerifySecurity(BaseModel):
    email: str
    security_answer: str
    new_password: str

class ForgotPasswordVerifyMFA(BaseModel):
    email: str
    code: str
    new_password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    new_password: str

class UserLogin(BaseModel):
    username: str
    password: str

class MFAVerify(BaseModel):
    token: str

class MFASetup(BaseModel):
    secret: str
    qr_code: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    mfa_enabled: bool
    salt: str
    encrypted_master_key: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class MFASetup(BaseModel):
    secret: str
    qr_code: str
