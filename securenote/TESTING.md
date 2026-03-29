# TESTING SUITE GUIDE

## Automated Test Coverage

### Backend Tests (Create tests if needed)

```bash
# Backend test setup
cd backend
pip install pytest pytest-asyncio httpx

# Create tests/test_auth.py
pytest tests/ -v
```

### Frontend Tests (Create tests if needed)

```bash
# Frontend test setup
cd frontend
npm install --save-dev vitest @testing-library/react

# Run tests
npm run test
```

## Manual Testing Endpoints

### Health & Status

```bash
# Health check
curl -X GET http://localhost:8000/health

# API info
curl -X GET http://localhost:8000/
```

### Authentication Endpoints

```bash
# 1. Register new user
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "email": "alice@example.com",
    "password": "SecurePassword123!"
  }'

# Response:
# {
#   "message": "User created successfully",
#   "user_id": 1,
#   "username": "alice"
# }

# 2. Login
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "password": "SecurePassword123!"
  }'

# Response:
# {
#   "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "token_type": "bearer",
#   "user": {
#     "id": 1,
#     "username": "alice",
#     "email": "alice@example.com",
#     "mfa_enabled": false
#   }
# }

# Save token for next requests
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# 3. Setup MFA
curl -X POST http://localhost:8000/auth/mfa/setup \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "secret": "JBSWY3DPEHPK3PXP",
#   "qr_code": "data:image/png;base64,iVBORw0KGgo..."
# }

# 4. Verify MFA Token
curl -X POST http://localhost:8000/auth/mfa-verify \
  -H "Content-Type: application/json" \
  -d '{"token": "123456"}'
```

### Notes Endpoints

```bash
# 1. Save encrypted note
curl -X POST http://localhost:8000/notes/save \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Secret Note",
    "ciphertext": "a1b2c3d4e5f6:iv7f8e9d:tag1a2b3c"
  }'

# Response:
# {
#   "message": "Note saved successfully",
#   "note_id": 1
# }

# 2. List all notes
curl -X GET http://localhost:8000/notes \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "notes": [
#     {
#       "id": 1,
#       "title": "My Secret Note",
#       "ciphertext": "a1b2c3d4e5f6:iv7f8e9d:tag1a2b3c",
#       "created_at": "2024-03-26T10:30:00"
#     }
#   ],
#   "count": 1
# }

# 3. Get specific note
curl -X GET http://localhost:8000/notes/1 \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "id": 1,
#   "title": "My Secret Note",
#   "ciphertext": "a1b2c3d4e5f6:iv7f8e9d:tag1a2b3c",
#   "created_at": "2024-03-26T10:30:00"
# }

# 4. Delete note
curl -X DELETE http://localhost:8000/notes/1 \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "message": "Note deleted successfully"
# }
```

### Security Endpoints

```bash
# 1. Analyze login for anomalies
curl -X POST http://localhost:8000/security/analyze-login \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "wrong_password_count": 2,
    "forgot_password_count": 0
  }'

# Response:
# {
#   "score": 0.15,
#   "is_anomaly": false,
#   "risk_level": "LOW",
#   "action": "ALLOW",
#   "message": "Login successful"
# }

# High risk example:
curl -X POST http://localhost:8000/security/analyze-login \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "wrong_password_count": 5,
    "forgot_password_count": 2
  }'

# Response:
# {
#   "score": 0.95,
#   "is_anomaly": true,
#   "risk_level": "HIGH",
#   "action": "REQUIRE_MFA",
#   "message": "Suspicious activity detected. Please verify with MFA."
# }

# 2. Get security alerts
curl -X GET http://localhost:8000/security/alerts \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "alerts": [
#     {
#       "id": 1,
#       "type": "anomaly_login",
#       "risk_level": "HIGH",
#       "message": "Suspicious login detected - score: 0.95",
#       "created_at": "2024-03-26T10:35:00"
#     }
#   ],
#   "count": 1
# }

# 3. Get specific alert
curl -X GET http://localhost:8000/security/alerts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### WebSocket Real-Time Alerts

```bash
# Install wscat if not present
npm install -g wscat

# Connect to alerts WebSocket
wscat -c "ws://localhost:8000/ws/alerts/$TOKEN"

# Once connected, you can:
# 1. Send test messages (will get ack back)
# 2. Receive real-time alerts from server

# Example alert message:
# {
#   "type": "alert",
#   "alert": {
#     "id": 1,
#     "type": "anomaly_login",
#     "risk_level": "HIGH",
#     "message": "Suspicious login detected"
#   },
#   "timestamp": "2024-03-26T10:35:00.123456"
# }
```

## Browser Testing

### Network Activity Monitoring

Open Chrome DevTools (F12) → Network tab:

1. **Register**
   - POST /auth/register
   - Status: 200
   - Headers: Content-Type: application/json
   - Payload: encrypted password sent (standard HTTP, HTTPS in production)

2. **Login**
   - POST /auth/login
   - Status: 200
   - Response body contains JWT token
   - Token stored in localStorage

3. **Save Note**
   - POST /notes/save
   - Status: 200
   - Body: encrypted ciphertext (not readable)
   - Header: Authorization: Bearer <token>

4. **Crypto Operations**
   - All encryption happens in browser
   - Console: No plaintext visible
   - Only ciphertext sent to server

### Console Testing

```javascript
// Test crypto.js functions
import * as crypto from './utils/crypto.js';

(async () => {
  // 1. Generate salt
  const salt = crypto.generateSalt();
  console.log('Salt:', salt);

  // 2. Derive key
  const password = "testPass123";
  const key = await crypto.deriveKey(password, salt);
  console.log('Key derived:', key);

  // 3. Encrypt
  const plaintext = "Secret message";
  const encrypted = await crypto.encrypt(plaintext, key);
  console.log('Encrypted:', encrypted);

  // 4. Decrypt
  const decrypted = await crypto.decrypt(
    encrypted.ciphertext,
    encrypted.iv,
    key
  );
  console.log('Decrypted:', decrypted);
  console.log('Match:', plaintext === decrypted);

  // 5. Hash
  const hash = await crypto.hashString("test");
  console.log('Hash:', hash);
})();
```

## Rate Limiting Tests

### Test Login Rate Limit (5/min)

```bash
#!/bin/bash
for i in {1..7}; do
  echo "Attempt $i:"
  curl -X POST http://localhost:8000/auth/login \
    -H "Content-Type: application/json" \
    -d '{
      "username": "testuser",
      "password": "wrongpass"
    }' \
    -w "\nStatus: %{http_code}\n\n"
  sleep 15  # 15 seconds between attempts
done

# Results:
# Attempts 1-5: 401 Unauthorized
# Attempt 6: 429 Too Many Requests (rate limited)
# Attempt 7: 429 Too Many Requests (still rate limited)
```

### Test Register Rate Limit (3/min)

```bash
#!/bin/bash
for i in {1..5}; do
  echo "Attempt $i:"
  curl -X POST http://localhost:8000/auth/register \
    -H "Content-Type: application/json" \
    -d "{
      \"username\": \"user$i\",
      \"email\": \"user$i@test.com\",
      \"password\": \"Pass123!\"
    }" \
    -w "\nStatus: %{http_code}\n\n"
  sleep 15
done

# Results:
# Attempts 1-3: 200 Created (or 400 if exists)
# Attempt 4: 429 Too Many Requests
# Attempt 5: 429 Too Many Requests
```

## Error Scenario Testing

### Missing Authorization Header

```bash
curl -X GET http://localhost:8000/notes

# Response:
# HTTP/1.1 401 Unauthorized
# {
#   "detail": "Missing authorization token"
# }
```

### Invalid Token

```bash
curl -X GET http://localhost:8000/notes \
  -H "Authorization: Bearer invalid_token_here"

# Response:
# HTTP/1.1 401 Unauthorized
# {
#   "detail": "Invalid token"
# }
```

### Expired Token (manually created old token)

```bash
curl -X GET http://localhost:8000/notes \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Response:
# HTTP/1.1 401 Unauthorized
# {
#   "detail": "Invalid token"
# }
```

### Non-Existent Note

```bash
curl -X GET http://localhost:8000/notes/99999 \
  -H "Authorization: Bearer $TOKEN"

# Response:
# HTTP/1.1 404 Not Found
# {
#   "detail": "Note not found"
# }
```

### Invalid Request Body

```bash
curl -X POST http://localhost:8000/notes/save \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test"
    // Missing "ciphertext" field
  }'

# Response:
# HTTP/1.1 422 Unprocessable Entity
# {
#   "detail": [
#     {
#       "loc": ["body", "ciphertext"],
#       "msg": "field required",
#       "type": "value_error.missing"
#     }
#   ]
# }
```

## Performance Testing

### Encryption Speed Test

```javascript
(async () => {
  const crypto = await import('./utils/crypto.js');
  
  const sizes = [1000, 10000, 100000, 1000000];
  
  for (const size of sizes) {
    const text = "x".repeat(size);
    const salt = crypto.generateSalt();
    const key = await crypto.deriveKey("password", salt);
    
    console.time(`Encrypt ${size} bytes`);
    const encrypted = await crypto.encrypt(text, key);
    console.timeEnd(`Encrypt ${size} bytes`);
    
    console.time(`Decrypt ${size} bytes`);
    const decrypted = await crypto.decrypt(
      encrypted.ciphertext,
      encrypted.iv,
      key
    );
    console.timeEnd(`Decrypt ${size} bytes`);
  }
})();
```

### Database Query Performance

```bash
#!/bin/bash
# Time database operations

time {
  curl -X GET http://localhost:8000/notes \
    -H "Authorization: Bearer $TOKEN" > /dev/null
}

# Should be < 100ms
```

### API Load Test

```bash
# Using Apache Bench
ab -n 1000 -c 10 http://localhost:8000/health

# Using wrk (if installed)
wrk -t4 -c100 -d30s http://localhost:8000/health
```

## Security Testing

### SQL Injection Test

```bash
# Backend uses Pydantic validation - should be safe
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin; DROP TABLE users; --",
    "password": "anything"
  }'

# Should return 401 Unauthorized safely
# Database should not be affected
```

### XSS Test (Frontend)

```javascript
// Try to inject script through form
document.querySelector('input[name="title"]').value = 
  '<img src=x onerror="alert(\'XSS\')">';

// Should be escaped by React
// No alert should appear
```

### CORS Test

```bash
# Browser makes request with Origin header
curl -X OPTIONS http://localhost:8000/auth/login \
  -H "Origin: http://malicious.com" \
  -H "Access-Control-Request-Method: POST"

# Response should NOT include malicious.com
# Should only include whitelisted origins
```

## Database Inspection

```bash
# Connect to SQLite
sqlite3 securenote.db

# Useful queries
SELECT count(*) FROM users;
SELECT count(*) FROM notes;
SELECT count(*) FROM login_attempts;
SELECT count(*) FROM security_alerts;

# View recent attempts
SELECT * FROM login_attempts 
ORDER BY attempt_time DESC 
LIMIT 10;

# View user notes
SELECT n.id, n.title, n.created_at 
FROM notes n 
WHERE n.user_id = 1;
```

## Continuous Testing

### Watch Mode (Frontend)

```bash
cd frontend
npm run dev  # Auto-rebuilds on changes
```

### Watch Mode (Backend)

```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Test Data Generation

```javascript
// Generate test notes
async function generateTestData() {
  const token = "your_token_here";
  
  for (let i = 0; i < 10; i++) {
    const response = await fetch("http://localhost:8000/notes/save", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: `Test Note ${i}`,
        ciphertext: `encrypted_data_${i}:iv_${i}`
      })
    });
    console.log(`Note ${i} saved`);
  }
}

generateTestData();
```

---

See [DEPLOYMENT.md](./DEPLOYMENT.md) for more testing scenarios and production deployment guide.
