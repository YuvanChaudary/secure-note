from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.note import Note, NoteSave
from app.security.auth_utils import extract_token_from_header, get_user_from_token
from app.utils.rate_limiter import check_rate_limit
from database.db import get_session

router = APIRouter(prefix="/notes", tags=["notes"])


def get_current_user_from_request(req: Request) -> int:
    """Extract authenticated user ID from Authorization bearer token."""
    auth_header = req.headers.get("Authorization")
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token",
        )

    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

    return user_info[0]


async def save_encrypted_note(
    session: AsyncSession,
    user_id: int,
    title_cipher: str,
    body_cipher: str,
) -> int:
    """Persist encrypted note fields only; never decrypt or transform plaintext."""
    note = Note(
        user_id=user_id,
        title_cipher=title_cipher,
        body_cipher=body_cipher,
    )
    session.add(note)
    await session.commit()
    await session.refresh(note)
    return note.id


@router.post("/save", response_model=dict)
async def save_note(
    req: Request,
    note_data: NoteSave,
    session: AsyncSession = Depends(get_session),
):
    """
    Save encrypted note payload exactly as received.

    Input must contain only ciphertext values (title_cipher and body_cipher).
    The backend never decrypts or stores plaintext.
    """
    client_ip = req.client.host if req.client else "unknown"

    # Keep in-memory abuse protection for notes API.
    if not check_rate_limit("notes", client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many note requests. Try again later.",
        )

    user_id = get_current_user_from_request(req)
    note_id = await save_encrypted_note(
        session=session,
        user_id=user_id,
        title_cipher=note_data.title_cipher,
        body_cipher=note_data.body_cipher,
    )

    return {
        "status": "saved",
        "note_id": note_id,
    }


@router.get("/", response_model=dict)
async def get_notes(req: Request, session: AsyncSession = Depends(get_session)):
    """Return stored encrypted notes for the authenticated user."""
    user_id = get_current_user_from_request(req)

    result = await session.execute(
        select(Note).where(Note.user_id == user_id).order_by(Note.id.desc())
    )
    notes = result.scalars().all()

    note_list = [
        {
            "id": note.id,
            "title_cipher": note.title_cipher,
            "body_cipher": note.body_cipher,
            "created_at": note.created_at,
        }
        for note in notes
    ]

    return {
        "notes": note_list,
        "count": len(note_list),
    }


@router.get("/list", response_model=list[dict])
async def list_notes(req: Request, session: AsyncSession = Depends(get_session)):
    """Return ciphertext-only notes for the authenticated user in O(n)."""
    user_id = get_current_user_from_request(req)

    result = await session.execute(
        select(Note).where(Note.user_id == user_id).order_by(Note.id.desc())
    )
    notes = result.scalars().all()

    return [
        {
            "id": note.id,
            "title_cipher": note.title_cipher,
            "body_cipher": note.body_cipher,
        }
        for note in notes
    ]


@router.get("/{note_id}", response_model=dict)
async def get_note(
    req: Request,
    note_id: int,
    session: AsyncSession = Depends(get_session),
):
    """Return one encrypted note for the authenticated user."""
    user_id = get_current_user_from_request(req)

    result = await session.execute(
        select(Note).where(Note.id == note_id, Note.user_id == user_id)
    )
    note = result.scalar_one_or_none()

    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found",
        )

    return {
        "id": note.id,
        "title_cipher": note.title_cipher,
        "body_cipher": note.body_cipher,
        "created_at": note.created_at,
    }


@router.put("/{note_id}", response_model=dict)
async def update_note(
    req: Request,
    note_id: int,
    note_data: NoteSave,
    session: AsyncSession = Depends(get_session),
):
    """
    Update encrypted note payload.
    """
    user_id = get_current_user_from_request(req)

    result = await session.execute(
        select(Note).where(Note.id == note_id, Note.user_id == user_id)
    )
    note = result.scalar_one_or_none()

    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found",
        )

    note.title_cipher = note_data.title_cipher
    note.body_cipher = note_data.body_cipher
    await session.commit()
    await session.refresh(note)

    return {
        "status": "updated",
        "note_id": note.id,
    }


@router.delete("/{note_id}", response_model=dict)
async def delete_note(
    req: Request,
    note_id: int,
    session: AsyncSession = Depends(get_session),
):
    """Delete one note owned by the authenticated user."""
    user_id = get_current_user_from_request(req)

    result = await session.execute(
        select(Note).where(Note.id == note_id, Note.user_id == user_id)
    )
    note = result.scalar_one_or_none()

    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found",
        )

    await session.delete(note)
    await session.commit()

    return {"message": "Note deleted successfully"}
