from datetime import datetime

from pydantic import BaseModel
from sqlalchemy import DateTime, ForeignKey, Integer, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.db import Base


class Note(Base):
    """SQLAlchemy ORM model for encrypted user notes."""

    __tablename__ = "notes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title_cipher: Mapped[str] = mapped_column(Text, nullable=False)
    body_cipher: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user = relationship("User", back_populates="notes")

class NoteSave(BaseModel):
    title_cipher: str
    body_cipher: str

class NoteResponse(BaseModel):
    id: int
    title_cipher: str
    body_cipher: str
    created_at: str
    
class NoteDelete(BaseModel):
    note_id: int
