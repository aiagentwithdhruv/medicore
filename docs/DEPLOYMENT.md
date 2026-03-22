# Deployment: MediCore — AI Medical Assistant & Patient Monitoring System

## Overview

Deployment targets **AWS** for compute, storage, networking, and supporting services. The application uses **Supabase** (hosted PostgreSQL + pgvector) and external AI/notification services. Healthcare compliance (HIPAA) dictates additional encryption, audit, and access control requirements.

---

## Tech Stack Recap

| Component | Choice |
|-----------|--------|
| **Web app** | Next.js (Node.js); Doctor, Nurse, Patient, Admin, Lab portals (role-based) |
| Backend | Python FastAPI; containerized |
| Database | Supabase (PostgreSQL + pgvector) — external; connection string via env |
| Cache / Queue | Redis — ElastiCache |
| AI | OpenAI API — key via secrets |
| SMS | Twilio — credentials via secrets |
| Email | AWS SES — credentials via IAM |
| Object storage | AWS S3 (reports, audit archives) |
| Secrets | AWS Secrets Manager |
| Observability | CloudWatch Logs/Metrics; Sentry |

---

## AWS Architecture (Logical)

### Compute

- **Web app (Next.js):** ECS Fargate or Amplify Hosting; serves all role-based portals.
- **Backend:** FastAPI in containers (ECS Fargate); one service for API, separate task definition for workers.
- **Workers:** Async tasks (report parsing, RAG ingestion, alert processing, analytics aggregation) as separate ECS tasks consuming from Redis queue.

### Networking

- **VPC:** Private subnets for backend and workers; public subnets for ALB.
- **ALB:** TLS termination (ACM certificate); path-based routing: `/api/*` → FastAPI, `/*` → Next.js.
- **WebSocket:** ALB supports WebSocket for vitals streaming and alert push.
- **Outbound:** Backend needs access to OpenAI, Twilio, Supabase, SES, S3.

### Data and Caching

- **Supabase:** Hosted PostgreSQL; connection via pooler; RLS enforced; pgvector for RAG.
- **Redis (ElastiCache):** Private subnet; vitals threshold cache, alert queue, rate limiting, session state.
- **S3:** Encrypted bucket for medical reports (AES-256 server-side encryption); lifecycle policies per HIPAA retention.

### Secrets and Config

- **Secrets Manager:** Supabase URL/keys, OpenAI API key, Twilio credentials, encryption keys, JWT secret.
- **Environment:** Per-environment config (dev/staging/prod): API base URL, feature flags, log level, encryption toggle.

### DNS and TLS

- **Route 53:** `medicore.aiwithdhruv.com` → ALB.
- **ACM:** TLS certificates; HTTPS only in production. TLS 1.3 enforced.

---

## Containers

### Docker Setup

**Backend Dockerfile (multi-stage):**
```dockerfile
# Build stage
FROM python:3.11-slim AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Runtime stage
FROM python:3.11-slim
WORKDIR /app
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Frontend Dockerfile (multi-stage):**
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 3000
CMD ["npm", "start"]
```

**docker-compose.yml (local dev):**
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    env_file: ./backend/.env
    depends_on:
      - redis
    volumes:
      - ./backend:/app

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    env_file: ./frontend/.env
    depends_on:
      - backend

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  worker:
    build: ./backend
    command: python -m app.workers.main
    env_file: ./backend/.env
    depends_on:
      - redis
```

- **Images:** Store in ECR; tag by git SHA; promote same image across environments.
- **Health checks:** `GET /health` for FastAPI; Next.js server health. Used by ECS and ALB target groups.

---

## Environment Variables

### Backend

```env
# Supabase
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# OpenAI
OPENAI_API_KEY=

# Redis
REDIS_URL=redis://localhost:6379

# AWS
AWS_S3_BUCKET=medicore-reports
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=ap-south-1

# Twilio (SMS alerts)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=

# AWS SES (email)
SES_FROM_EMAIL=alerts@medicore.aiwithdhruv.com

# Security
ENCRYPTION_KEY=          # AES-256 key for PHI encryption
JWT_SECRET=
AUDIT_LOG_ENABLED=true

# App
APP_ENV=development
API_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
LOG_LEVEL=info

# AI Config
AI_DEFAULT_MODEL=gpt-4o
AI_CLASSIFICATION_MODEL=claude-haiku
AI_CONFIDENCE_THRESHOLD=0.6
AI_MAX_TOKENS=2000
```

### Frontend

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_WS_URL=ws://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_NAME=MediCore
```

---

## CI/CD Pipeline (GitHub Actions)

```yaml
name: CI/CD
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Backend tests
        run: |
          cd backend
          pip install -r requirements.txt -r requirements-test.txt
          pytest --cov
      - name: Frontend tests
        run: |
          cd frontend
          npm ci
          npm test
      - name: Lint
        run: |
          cd backend && ruff check .
          cd ../frontend && npm run lint

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - name: Build and push Docker images
        run: |
          aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_REGISTRY
          docker build -t $ECR_REGISTRY/medicore-backend:$GITHUB_SHA ./backend
          docker build -t $ECR_REGISTRY/medicore-frontend:$GITHUB_SHA ./frontend
          docker push $ECR_REGISTRY/medicore-backend:$GITHUB_SHA
          docker push $ECR_REGISTRY/medicore-frontend:$GITHUB_SHA

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to ECS
        run: |
          aws ecs update-service --cluster medicore --service medicore-api --force-new-deployment
          aws ecs update-service --cluster medicore --service medicore-web --force-new-deployment
```

---

## Monitoring and Health Checks

### Health Endpoints

- `GET /health` — DB connectivity, Redis, OpenAI reachability (public).
- `GET /health/detailed` — Component-level: DB latency, Redis latency, S3 access, Twilio status, queue depth (admin only).

### CloudWatch

- **Logs:** Structured JSON; log groups: `/medicore/api`, `/medicore/worker`, `/medicore/web`.
- **Metrics:** Request latency (p50/p95/p99), error rate, AI token usage, alert count, queue depth.
- **Alarms:** High error rate (>5%), high latency (p95 > 5s), alert queue backlog (>100), Supabase/Redis connection failures.

### Sentry

- Backend: FastAPI Sentry integration; capture exceptions with request context.
- Frontend: Next.js Sentry integration; capture client-side errors.
- AI-specific: Track hallucination rate, confidence drops, cost spikes.

### HIPAA-Specific Monitoring

- PHI access frequency per user (detect unusual access patterns).
- Failed authentication attempts (lockout after 5 failures).
- Encryption key rotation alerts (90-day cycle).
- Audit log completeness checks (daily automated validation).

---

## Security and Compliance

- **IAM:** Least-privilege roles for ECS tasks; no long-term keys in code.
- **Network:** Security groups restrict Redis/DB to VPC only; no public access.
- **Encryption:** S3 SSE (AES-256); application-level PHI encryption; TLS 1.3 in transit.
- **Secrets:** AWS Secrets Manager; rotate every 90 days.
- **Backup:** Supabase automatic backups; S3 versioning enabled; audit logs never deleted (7-year retention).
- **Access logging:** CloudTrail for AWS API calls; application audit logs for data access.

---

## Environments

| Environment | Backend | Frontend | DB | Redis |
|-------------|---------|----------|-----|-------|
| Dev | Local Docker | Local Docker | Supabase (dev project) | Local Redis |
| Staging | ECS Fargate (1 task) | ECS Fargate (1 task) | Supabase (staging) | ElastiCache (single node) |
| Production | ECS Fargate (2+ tasks, multi-AZ) | ECS Fargate (2+ tasks) | Supabase (prod, connection pooler) | ElastiCache (cluster mode) |

---

## References

- **PRD:** docs/PRD.md
- **Architecture:** docs/ARCHITECTURE.md
- **API:** docs/API_SPEC.md
- **DB schema:** docs/DB_SCHEMA.md
