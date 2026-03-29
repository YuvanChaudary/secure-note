from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import notes


class FakeNote:
    def __init__(self, note_id, title_cipher, body_cipher):
        self.id = note_id
        self.title_cipher = title_cipher
        self.body_cipher = body_cipher
        self.created_at = datetime.now(timezone.utc)


class FakeResult:
    def __init__(self, rows):
        self._rows = rows

    def scalars(self):
        return self

    def all(self):
        return self._rows

    def scalar_one_or_none(self):
        return self._rows[0] if self._rows else None


class FakeSession:
    def __init__(self, rows=None):
        self.rows = rows or []

    async def execute(self, _query):
        return FakeResult(self.rows)


def _build_client(fake_session: FakeSession) -> TestClient:
    app = FastAPI()

    async def override_get_session():
        yield fake_session

    app.include_router(notes.router)
    app.dependency_overrides[notes.get_session] = override_get_session
    return TestClient(app)


def test_save_note_ciphertext_only(monkeypatch):
    fake_session = FakeSession()
    client = _build_client(fake_session)

    captured = {}

    async def fake_save_encrypted_note(session, user_id, title_cipher, body_cipher):
        captured["session"] = session
        captured["user_id"] = user_id
        captured["title_cipher"] = title_cipher
        captured["body_cipher"] = body_cipher
        return 42

    monkeypatch.setattr(notes, "save_encrypted_note", fake_save_encrypted_note)
    monkeypatch.setattr(notes, "check_rate_limit", lambda *_: True)
    monkeypatch.setattr(notes, "get_current_user_from_request", lambda _req: 9)

    response = client.post(
        "/notes/save",
        json={"title_cipher": "base64title", "body_cipher": "base64body"},
        headers={"Authorization": "Bearer demo"},
    )

    assert response.status_code == 200
    assert response.json() == {"status": "saved", "note_id": 42}
    assert captured["user_id"] == 9
    assert captured["title_cipher"] == "base64title"
    assert captured["body_cipher"] == "base64body"


def test_list_notes_returns_encrypted_payload(monkeypatch):
    fake_session = FakeSession(
        rows=[
            FakeNote(1, "enc-title-1", "enc-body-1"),
            FakeNote(2, "enc-title-2", "enc-body-2"),
        ]
    )
    client = _build_client(fake_session)

    monkeypatch.setattr(notes, "get_current_user_from_request", lambda _req: 9)

    response = client.get("/notes/list", headers={"Authorization": "Bearer demo"})

    assert response.status_code == 200
    payload = response.json()
    assert isinstance(payload, list)
    assert payload[0]["id"] == 1
    assert payload[0]["title_cipher"] == "enc-title-1"
    assert payload[0]["body_cipher"] == "enc-body-1"
    assert payload[1]["id"] == 2
    assert payload[1]["title_cipher"] == "enc-title-2"
    assert payload[1]["body_cipher"] == "enc-body-2"
