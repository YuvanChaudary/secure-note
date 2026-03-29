# SecureNote - Docker Setup & Deployment Guide

## Prerequisites

- Docker Desktop installed (includes Docker Compose)
- 4GB RAM available
- ~2GB disk space
- All source files present

### Install Docker

**Windows/Mac:** Download from [Docker Desktop](https://www.docker.com/products/docker-desktop)

**Linux:**

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Verify
docker --version
docker ps
```

---

## Quick Start with Docker

### 1. Navigate to Project

```bash
cd e:\hire\ 4\ thon\securenote
```

### 2. Build and Start Services

```bash
# Build images and start services
docker-compose up --build

# Expected output:
# securenote-backend  | INFO: Uvicorn running on http://0.0.0.0:8000
# securenote-frontend | VITE v5.0.0 ready in XXX ms
```

### 3. Access Application

```bash
Frontend:     http://localhost:3000
Backend:      http://localhost:8000
API Docs:     http://localhost:8000/docs
Health Check: http://localhost:8000/health
```

### 4. Stop Services

```bash
# Stop all services
docker-compose down

# Remove volumes (data) as well
docker-compose down -v
```

---

## Detailed Docker Setup

### Step 1: Verify Docker Installation

```bash
# Check Docker
docker --version
# Expected: Docker version XX.X.X

# Check Docker Compose
docker-compose --version
# Expected: Docker Compose version XX.X.X

# Check Docker Running
docker ps
# Expected: Successful response
```

### Step 2: Build Docker Images

```bash
# Build both images
docker-compose build

# Or build specific service
docker-compose build backend
docker-compose build frontend

# View built images
docker images | grep securenote
```

**Expected output:**

```text
REPOSITORY              TAG     IMAGE ID
securenote-backend      latest  abc123def456
securenote-frontend     latest  def456ghi789
```

### Step 3: Start Services

```bash
# Start all services
docker-compose up

# Start in background (detached mode)
docker-compose up -d

# View running containers
docker ps
# Shows: securenote-backend, securenote-frontend running
```

### Step 4: Check Service Status

```bash
# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Follow logs in real-time
docker-compose logs -f --tail 100
```

---

## Docker Commands Reference

### Container Management

```bash
# Start services
docker-compose up
docker-compose up -d (background)

# Stop services
docker-compose stop

# Restart services
docker-compose restart

# Remove containers and networks
docker-compose down
docker-compose down -v (also remove volumes)

# View running containers
docker ps
docker ps -a (including stopped)
```

### Image Management

```bash
# Build images
docker-compose build
docker-compose build --no-cache (fresh build)

# View images
docker images
docker images | grep securenote

# Remove images
docker rmi <image_id>
docker rmi $(docker images -q 'securenote*')
```

### Debugging

```bash
# View logs
docker-compose logs backend
docker-compose logs frontend
docker-compose logs -f (follow in real-time)

# Execute command in container
docker-compose exec backend sh
docker-compose exec frontend sh

# Check resource usage
docker stats

# Inspect container
docker inspect <container_name>
docker inspect securenote-backend
```

---

## Health Checks

### Check Backend

```bash
# In terminal
curl http://localhost:8000/health

# Expected response
{"status":"ok","service":"SecureNote"}

# Or from another container
docker-compose exec backend curl http://localhost:8000/health
```

### Check Frontend

```bash
# In browser
http://localhost:3000

# Or from terminal
curl http://localhost:3000 | head -20
```

### Check Database

```bash
# Connect to backend container
docker-compose exec backend /bin/bash

# Inside container, check database
sqlite3 /data/securenote.db

# In SQLite shell
.tables
.schema users
SELECT COUNT(*) FROM users;
.exit
```

### Check Network

```bash
# Verify Docker network
docker network ls | grep securenote

# Inspect network
docker network inspect securenote-network

# Test container-to-container connectivity
docker-compose exec frontend ping backend
# Should get response
```

---

## Environment Variables in Docker

### Backend Environment

```yaml
# docker-compose.yml backend section
environment:
  - JWT_SECRET_KEY=securenote-jwt-secret-key-2024-change-in-production
  - BACKEND_ENCRYPTION_KEY=securenote-backend-key-2024
  - DB_PATH=/data/securenote.db
  - DATABASE_URL=sqlite:////data/securenote.db
```

### Frontend Environment

```yaml
# docker-compose.yml frontend section
environment:
  - VITE_API_URL=http://localhost:8000
```

### Override Environment Variables

```bash
# Method 1: Command line
docker-compose -e JWT_SECRET_KEY=your-secret up

# Method 2: .env file
# Create .env (automatically loaded)
JWT_SECRET_KEY=your-secret
database_URL=postgresql://...

docker-compose up

# Method 3: .env.production file
# For production deployments
```

---

## Volumes and Data Persistence

### Backend Data Volume

```yaml
# backend service volumes:
volumes:
  - ./backend/data:/data
  # Maps local ./backend/data to container /data
  # Database file: /data/securenote.db
```

### Verify Data Persistence

```bash
# Create test note via API

# Stop containers
docker-compose down

# Start containers again
docker-compose up -d

# Note should still exist (persisted)
```

### Reset Data

```bash
# Remove volume (deletes data)
docker-compose down -v

# Or manually delete
rm -rf backend/data/securenote.db
```

---

## Networking

### Container Communication

```text
Frontend Container → Backend Container
(internal Docker network: securenote-network)

Frontend → Backend URL (internal): http://backend:8000
Frontend → Backend URL (external): http://localhost:8000
```

### Port Mapping

```yaml
# docker-compose.yml
ports:
  - "8000:8000"   # host:container
  # localhost:8000 → container:8000

  - "3000:3000"   # host:container
  # localhost:3000 → container:3000
```

### Custom Port Mapping

```bash
# Change ports in docker-compose.yml
ports:
  - "8080:8000"  # Backend on 8080
  - "3001:3000"  # Frontend on 3001

# Rebuild and restart
docker-compose up --build
```

---

## Common Docker Issues

### Issue: Port already in use

```bash
# Find process on port
Windows: netstat -ano | findstr :8000
Mac/Linux: lsof -i :8000

# Kill process
Windows: taskkill /PID <PID> /F
Mac/Linux: kill -9 <PID>

# Or use different port in docker-compose.yml
```

### Issue: Out of disk space

```bash
# Clean up Docker system
docker system prune -a --volumes

# Or specifically
docker container prune
docker image prune
docker network prune
docker volume prune
```

### Issue: Container exits immediately

```bash
# Check logs
docker-compose logs backend
docker-compose logs frontend

# Rebuild images
docker-compose down
docker-compose build --no-cache
docker-compose up
```

### Issue: Cannot connect to backend from frontend

```bash
# Check if backend is running
docker-compose ps

# Check logs
docker-compose logs backend

# Check network
docker network inspect securenote-network

# Verify URL in frontend
# Should be: http://backend:8000 (internal)
# Or: http://localhost:8000 (from host)
```

### Issue: Database permission denied

```bash
# Check backend/data directory permissions
ls -la backend/data

# Fix permissions
chmod 755 backend/data
chmod 644 backend/data/securenote.db

# Or rebuild from scratch
rm -rf backend/data/
docker-compose down -v
docker-compose up --build
```

---

## Monitoring & Logging

### View Real-time Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend

# Last N lines
docker-compose logs -f --tail 50

# With timestamps
docker-compose logs -f --timestamps
```

### Resource Monitoring

```bash
# Real-time resource usage
docker stats

# Specific container
docker stats securenote-backend

# Save stats to file
docker stats > stats.txt
```

### Inspect Container

```bash
# Full container details
docker inspect securenote-backend | jq .

# Specific field
docker inspect -f '{{.State.Status}}' securenote-backend

# IP address
docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' securenote-backend
```

---

## Production Deployment

### Step 1: Update Environment Variables

```yaml
# docker-compose.yml for production
environment:
  - JWT_SECRET_KEY=<generate-strong-key>
  - BACKEND_ENCRYPTION_KEY=<generate-strong-key>
  - DATABASE_URL=postgresql://user:password@postgres:5432/securenote
```

### Step 2: Use Production Database

```yaml
# Add PostgreSQL service
postgres:
  image: postgres:15
  environment:
    POSTGRES_DB: securenote
    POSTGRES_USER: securenote_user
    POSTGRES_PASSWORD: strong_password_here
  volumes:
    - postgres_data:/var/lib/postgresql/data
  networks:
    - securenote-network

volumes:
  postgres_data:
```

### Step 3: Add SSL/HTTPS

```bash
# Use reverse proxy (nginx)
# Configure SSL certificates
# Route traffic to containers
```

### Step 4: Deploy

```bash
# Pull latest code
git pull

# Build production images
docker-compose -f docker-compose.yml build

# Start services
docker-compose up -d

# Verify
docker ps
curl https://your-domain.com/health
```

---

## Debugging Inside Container

### Execute Shell in Container

```bash
# Backend shell
docker-compose exec backend /bin/bash

# Inside container, check:
# - Environment variables
env | grep -E "JWT|DATABASE|API"

# - Python packages
pip list

# - Database
sqlite3 /data/securenote.db

# - Logs
tail -100 /var/log/app.log
```

### Run Python in Container

```bash
# Execute Python command
docker-compose exec backend python -c "import fastapi; print('OK')"

# Interactive Python shell
docker-compose exec backend python

# Inside Python:
>>> import fastapi
>>> print(fastapi.__version__)
```

### Check API from Container

```bash
# From frontend container
docker-compose exec frontend curl http://backend:8000/health

# From backend container
docker-compose exec backend curl http://localhost:8000/health
```

---

## Docker Compose Override

### Create docker-compose.override.yml

```yaml
# docker-compose.override.yml (local development overrides)

version: '3.8'

services:
  backend:
    environment:
      - LOG_LEVEL=DEBUG
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    environment:
      - DEBUG=true
```

### Usage

```bash
# Automatically loads both files
docker-compose up

# Specific configuration
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up
```

---

## Docker Best Practices

### 1. Use Specific Image Tags

```dockerfile
# ❌ Bad
FROM node:latest

# ✅ Good
FROM node:18-alpine
```

### 2. Multi-stage Builds (Production)

```dockerfile
# Build stage
FROM node:18 as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runtime stage
FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
CMD ["npm", "run", "preview"]
```

### 3. Layer Caching

```dockerfile
# ✅ Good ordering (expensive operations last)
COPY package.json ./
RUN npm install
COPY . .
```

### 4. Health Checks

```yaml
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

---

## Quick Reference

| Task | Command |
| --- | --- |
| Start services | `docker-compose up -d` |
| Stop services | `docker-compose down` |
| View logs | `docker-compose logs -f` |
| Rebuild images | `docker-compose build --no-cache` |
| Execute command | `docker-compose exec backend sh` |
| View running | `docker ps` |
| Remove all data | `docker-compose down -v` |
| Resource usage | `docker stats` |
| Network inspect | `docker network inspect securenote-network` |
| Clean up | `docker system prune -a` |

---

## Checklist for Docker Setup

- [ ] Docker Desktop installed and running
- [ ] All source files present
- [ ] .env file exists with required variables
- [ ] docker-compose.yml exists and valid
- [ ] Both Dockerfiles exist and valid
- [ ] `docker-compose build` succeeds
- [ ] `docker-compose up` starts all services
- [ ] Backend health check returns OK
- [ ] Frontend loads on [http://localhost:3000](http://localhost:3000)
- [ ] API docs available on [http://localhost:8000/docs](http://localhost:8000/docs)
- [ ] Database file created automatically
- [ ] Services stop cleanly with `docker-compose down`
- [ ] Data persists after restart
- [ ] No errors in logs

---

**Version:** 1.0
**Last Updated:** March 2024
**Status:** ✅ Production Ready
