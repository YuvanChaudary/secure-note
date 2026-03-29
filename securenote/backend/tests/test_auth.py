from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import auth
from app.security.encryption import decrypt_data, encrypt_data


class DummyAuthDB:
    def __init__(self):
        self.users = {}
        self.login_attempts = []

    def get_user_by_username(self, username):
        return self.users.get(username)

    def create_user(self, username, email, password_hash):
        self.users[username] = {
            "id": 1,
            "username": username,
            "email": email,
            "password_hash": password_hash,
            "mfa_enabled": 0,
        }
        return 1

    def log_login_attempt(self, username, client_ip, success):
        self.login_attempts.append((username, client_ip, success))


def _build_client() -> TestClient:
    app = FastAPI()
    app.include_router(auth.router)
    return TestClient(app)


def test_register_success(monkeypatch):
    db = DummyAuthDB()
    monkeypatch.setattr(auth, "db", db)
    monkeypatch.setattr(auth, "check_rate_limit", lambda *_: True)
    monkeypatch.setattr(auth, "hash_password", lambda _: "hashed_pw")

    client = _build_client()
    response = client.post(
        "/auth/register",
        json={"username": "alice", "email": "alice@example.com", "password": "secret"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["username"] == "alice"
    assert payload["user_id"] == 1
    assert db.users["alice"]["password_hash"] == "hashed_pw"


def test_login_success(monkeypatch):
    db = DummyAuthDB()
    db.users["alice"] = {
        "id": 7,
        "username": "alice",
        "email": "alice@example.com",
        "password_hash": "hashed_pw",
        "mfa_enabled": 0,
    }

    monkeypatch.setattr(auth, "db", db)
    monkeypatch.setattr(auth, "check_rate_limit", lambda *_: True)
    monkeypatch.setattr(auth, "verify_password", lambda plain, hashed: plain == "secret" and hashed == "hashed_pw")
    monkeypatch.setattr(auth, "create_access_token", lambda uid, username: f"token-{uid}-{username}")

    client = _build_client()
    response = client.post("/auth/login", json={"username": "alice", "password": "secret"})

    assert response.status_code == 200
    payload = response.json()
    assert payload["access_token"] == "token-7-alice"
    assert payload["token_type"] == "bearer"
    assert payload["user"]["username"] == "alice"


def test_login_invalid_credentials(monkeypatch):
    db = DummyAuthDB()
    db.users["alice"] = {
        "id": 7,
        "username": "alice",
        "email": "alice@example.com",
        "password_hash": "hashed_pw",
        "mfa_enabled": 0,
    }

    monkeypatch.setattr(auth, "db", db)
    monkeypatch.setattr(auth, "check_rate_limit", lambda *_: True)
    monkeypatch.setattr(auth, "verify_password", lambda *_: False)

    client = _build_client()
    response = client.post("/auth/login", json={"username": "alice", "password": "wrong"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid credentials"


def test_encryption_round_trip():
    plaintext = "zero-knowledge-test"
    ciphertext = encrypt_data(plaintext)

    assert isinstance(ciphertext, str)
    assert ciphertext != plaintext
    assert decrypt_data(ciphertext) == plaintext


def test_encryption_rejects_invalid_payload():
    try:
        decrypt_data("not-valid-base64")
        assert False, "expected ValueError for invalid ciphertext"
    except ValueError:
        assert True
