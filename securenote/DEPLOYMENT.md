# DEPLOYMENT & TESTING GUIDE

## Quick Start (5 minutes)

### Using Docker (Recommended)
```bash
cd securenote
docker-compose up --build
```

Then access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Manual Setup (Linux/Mac)
```bash
# Terminal 1: Backend
cd securenote/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pytest app.main:app --reload  # Or use: python -m uvicorn app.main:app --reload

# Terminal 2: Frontend
cd securenote/frontend
npm install
npm run dev
```

### Manual Setup (Windows)
```bash
# Terminal 1: Backend
cd securenote\backend
python -m venv venv
venv\Scripts\activate.bat
pip install -r requirements.txt
uvicorn app.main:app --reload

# Terminal 2: Frontend
cd securenote\frontend
npm install
npm run dev
```

## Testing Workflow

### 1. Health Check
```bash
curl http://localhost:8000/health
# Expected: {"status": "ok", "service": "SecureNote", "version": "1.0.0"}
```

### 2. User Registration
```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### 3. User Login
```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "TestPass123!"
  }'

# Store the token from response
export TOKEN="eyJhbGci..."
```

### 4. Create Encrypted Note
```bash
curl -X POST http://localhost:8000/notes/save \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Secret Note",
    "ciphertext": "encrypted_data_hex:iv_hex"
  }'
```

### 5. List Notes
```bash
curl -X GET http://localhost:8000/notes \
  -H "Authorization: Bearer $TOKEN"
```

### 6. Security Analysis
```bash
curl -X POST http://localhost:8000/security/analyze-login \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "wrong_password_count": 2,
    "forgot_password_count": 0
  }'
```

### 7. WebSocket Alert Connection
```bash
# Using wscat (npm install -g wscat)
wscat -c "ws://localhost:8000/ws/alerts/$TOKEN"
```

## Frontend Testing

### Access Points
1. **Landing Page**: http://localhost:3000
2. **Register**: http://localhost:3000/register
3. **Login**: http://localhost:3000/login
4. **Dashboard**: http://localhost:3000/dashboard
5. **Editor**: http://localhost:3000/editor

### Test Credentials
```
Username: testuser
Password: TestPass123!
```

### Frontend Crypto Test
In browser console:
```javascript
import { deriveKey, generateSalt, encrypt, decrypt } from './utils/crypto.js';

(async () => {
  const password = "myPassword";
  const plaintext = "Secret message";
  
  // Key derivation
  const salt = generateSalt();
  const key = await deriveKey(password, salt);
  
  // Encryption
  const encrypted = await encrypt(plaintext, key);
  console.log('Encrypted:', encrypted);
  
  // Decryption
  const decrypted = await decrypt(encrypted.ciphertext, encrypted.iv, key);
  console.log('Decrypted:', decrypted);
  console.log('Match:', plaintext === decrypted);
})();
```

## Rate Limiting Tests

### Test Login Rate Limiting (5/min)
```bash
for i in {1..6}; do
  curl -X POST http://localhost:8000/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username": "testuser", "password": "wrong"}'
  echo "Attempt $i"
  sleep 1
done
# 6th request should return 429 Too Many Requests
```

### Test Register Rate Limiting (3/min)
```bash
for i in {1..4}; do
  curl -X POST http://localhost:8000/auth/register \
    -H "Content-Type: application/json" \
    -d "{\"username\": \"user$i\", \"email\": \"user$i@test.com\", \"password\": \"pass$i\"}"
  echo "Attempt $i"
  sleep 1
done
# 4th request should return 429 Too Many Requests
```

## Performance Testing

### Backend Load Test (Artillery)
```bash
npm install -g artillery

# Create load-test.yml
cat > load-test.yml << 'EOF'
config:
  target: "http://localhost:8000"
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"

scenarios:
  - name: "Health Check"
    flow:
      - get:
          url: "/health"

  - name: "Login"
    flow:
      - post:
          url: "/auth/login"
          json:
            username: "testuser"
            password: "TestPass123!"
EOF

artillery run load-test.yml
```

### Database Query Performance
```bash
# Login and save 100 notes
export TOKEN="..."
for i in {1..100}; do
  curl -X POST http://localhost:8000/notes/save \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"title\": \"Note $i\", \"ciphertext\": \"data:iv\"}" \
    -w "Time: %{time_total}s\n"
done
```

## Security Testing

### 1. XSS Protection (Browser Console)
```javascript
// Try to inject script through note title
fetch("/notes/save", {
  method: "POST",
  headers: {"Authorization": "Bearer " + token},
  body: JSON.stringify({
    title: "<img src=x onerror=alert('XSS')>",
    ciphertext: "..."
  })
});
// Should be escaped on frontend
```

### 2. SQL Injection (Backend)
```bash
# SQL injection attempt in login
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "user\"; DROP TABLE users; --",
    "password": "anything"
  }'
# Should return auth error safely
```

### 3. JWT Token Manipulation
```bash
# Try expired token
export OLD_TOKEN="eyJhbGc..."  # Old token
curl -X GET http://localhost:8000/notes \
  -H "Authorization: Bearer $OLD_TOKEN"
# Should return 401 Unauthorized
```

### 4. Missing Auth Header
```bash
curl -X GET http://localhost:8000/notes
# Should return 401 Unauthorized
```

### 5. Anomaly Detection Test
```bash
# High risk - multiple failed attempts
for i in {1..5}; do
  curl -X POST http://localhost:8000/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username": "testuser", "password": "wrong"}'
done

# Then check security alerts
curl -X GET http://localhost:8000/security/alerts \
  -H "Authorization: Bearer $TOKEN"
```

## Database Inspection

### View Database Contents (SQLite)
```bash
sqlite3 securenote.db

# List tables
.tables

# View users
SELECT id, username, email, mfa_enabled FROM users;

# View notes
SELECT id, user_id, title, created_at FROM notes;

# View login attempts
SELECT username, ip_address, succeeded, attempt_time FROM login_attempts;

# View security alerts
SELECT user_id, alert_type, risk_level, message, created_at FROM security_alerts;
```

## Docker Testing

### Check Container Logs
```bash
# Backend logs
docker logs securenote-backend -f

# Frontend logs
docker logs securenote-frontend -f
```

### Shell into Container
```bash
# Backend
docker exec -it securenote-backend bash
python -m pytest  # Run tests if available

# Frontend
docker exec -it securenote-frontend bash
npm run lint
```

### Verify Network Connectivity
```bash
docker exec securenote-frontend curl http://securenote-backend:8000/health
```

## Troubleshooting

### Backend Won't Start
```bash
# Check Python version
python --version  # Should be 3.10+

# Check if port 8000 is in use
lsof -i :8000  # On Linux/Mac
netstat -ano | findstr :8000  # On Windows

# Check dependencies
pip list | grep fastapi
```

### Frontend Won't Build
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check Node version
node --version  # Should be 18+

# Check Vite
npm list vite
```

### Database Issues
```bash
# Reset database
rm securenote.db
python -c "from database.db import init_db; init_db()"

# Check database file size
ls -lh securenote.db
```

### CORS Issues
```bash
# Backend should allow localhost:3000
# Check main.py CORSMiddleware config
curl -X OPTIONS http://localhost:8000/auth/login \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST"
```

## Production Deployment Checklist

### Before Deployment
- [ ] Change JWT_SECRET_KEY to strong random value
- [ ] Change BACKEND_ENCRYPTION_KEY to strong random value
- [ ] Set up HTTPS/SSL certificate
- [ ] Update CORS_ORIGINS to production domain
- [ ] Switch to PostgreSQL (optional but recommended)
- [ ] Set up environment variables
- [ ] Enable logging and monitoring
- [ ] Configure rate limits for production load
- [ ] Set up database backups
- [ ] Create admin user
- [ ] Test all features in staging

### Deployment Steps
```bash
# 1. Clone repository on production server
git clone <repo-url> securenote
cd securenote

# 2. Set environment variables
cp .env.example .env
# Edit .env with production values

# 3. Build and start with Docker
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# 4. Verify services
curl https://yourdomain.com/health

# 5. Monitor logs
docker-compose logs -f
```

## Performance Optimization

### Database Indexing
```sql
-- Add indexes for common queries
CREATE INDEX idx_notes_user_id ON notes(user_id);
CREATE INDEX idx_login_attempts_username ON login_attempts(username);
CREATE INDEX idx_alerts_user_id ON security_alerts(user_id);
```

### Frontend Optimization
```bash
cd frontend
npm run build  # Create optimized build
# Output in dist/ ready for CDN
```

### Backend Optimization
- Use connection pooling for PostgreSQL
- Enable Redis caching (future enhancement)
- Implement request batching
- Use async endpoints (already implemented)

## Scaling Considerations

1. **Horizontal Scaling**: Add multiple backend instances behind load balancer
2. **Database Replication**: PostgreSQL streaming replication
3. **Caching**: Redis for session/alert caching
4. **CDN**: Nginx reverse proxy for static frontend assets
5. **Monitoring**: ELK stack or CloudWatch for logs

---

For more details, see [README.md](./README.md)
