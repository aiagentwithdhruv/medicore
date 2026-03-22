# Architecture: MediCore — AI Medical Assistant & Patient Monitoring System

## Purpose

This document describes the high-level architecture for MediCore. It aligns with the tech stack (Next.js, FastAPI, Supabase, Redis, OpenAI, Twilio, AWS) and the feature set in docs/PRD.md. Implementation must place components in the correct layers described here.

---

## High-Level View

```
+-----------------------------------------------------------------------------+
|  Clients: Doctor Portal (web), Nurse Dashboard (web), Patient Portal (web), |
|           Admin Panel (web), Lab Interface (web)                             |
+-----------------------------------------------------------------------------+
                                    |
                                    v
+-----------------------------------------------------------------------------+
|  API Gateway / Load Balancer (AWS ALB)                                       |
+-----------------------------------------------------------------------------+
                                    |
         +--------------------------+---------------------------+
         v                          v                           v
+-----------------+        +-----------------+        +-----------------+
|  Next.js App    |        |  FastAPI Backend |        |  Webhooks /     |
|  (All portals   |        |  (REST + WS)    |        |  Inbound        |
|   role-based)   |        |                 |        |  (IoT devices,  |
|                 |        |                 |        |   Lab systems)  |
+--------+--------+        +--------+--------+        +--------+--------+
         |                          |                           |
         |                          |    +----------------------+
         |                          v    v
         |                 +--------------------------------------+
         |                 |  Services Layer                       |
         |                 |  (Symptom Analysis, Report Intel,     |
         |                 |   Vitals Monitor, Alert Engine,       |
         |                 |   RAG/Knowledge, Patient Mgmt,       |
         |                 |   Clinical Decision, Audit,           |
         |                 |   Notification, Analytics)            |
         |                 +--------------------------------------+
         |                                  |
         |                                  v
         |                 +--------------------------------------+
         |                 |  Repositories / Integrations          |
         |                 |  (Supabase, Redis, S3, Twilio, SES)  |
         |                 +--------------------------------------+
         |                                  |
         v                                  v
+-----------------+        +--------------------------------------+
|  Supabase       |        |  External: OpenAI, Twilio, AWS SES,  |
|  (PostgreSQL +  |        |  S3, optional IoT gateway            |
|   pgvector,     |        +--------------------------------------+
|   Auth, RLS)    |
+-----------------+
         |
    Redis (cache,
     alert queues,
     rate limiting)
```

---

## Component Roles

### Interfaces (Role-Based, Single App)

- **Doctor Portal:** Patient reports, AI analysis review, treatment decisions, critical alerts, shift handoff summaries. Routes under `/doctor/*`.
- **Nurse Dashboard:** Multi-patient vitals monitoring, alert management, patient observations, shift handoff. Routes under `/nurse/*`.
- **Patient Portal:** Symptom checker, report viewer, appointment management, health history. Routes under `/patient/*`.
- **Admin Panel:** System configuration, user management, knowledge base, compliance reports. Routes under `/admin/*`.
- **Lab Interface:** Report upload, result linking, quality checks. Routes under `/lab/*`.

### Frontend — Web (Next.js + TypeScript)

- **Responsibilities:** All role-based portals; real-time vitals via WebSocket; report visualization; alert notifications; responsive design.
- **Communication:** REST to FastAPI for CRUD; WebSocket for live vitals and alerts.
- **Layers:** `app/`, `components/`, `hooks/`, `lib/`, `services/`, `types/`.

### Backend (Python + FastAPI)

- **Responsibilities:** REST and WebSocket APIs; medical AI services; vitals processing; alert engine; RAG pipeline; audit logging; notification dispatch.
- **Layers:**
  - **Routes:** HTTP and WebSocket entrypoints; thin, validation and dependency injection only.
  - **Services:** Symptom analysis, report intelligence, vitals monitoring, alert engine, medical RAG, patient management, clinical decision support, audit, notification, analytics.
  - **Repositories:** Supabase (PostgreSQL) access; all DB access through this layer.
  - **Integrations:** OpenAI, Twilio, AWS SES, S3; behind adapter interfaces.
  - **Core:** Config, security (encryption, RBAC), logging, middleware.

### Data Stores

- **Supabase (PostgreSQL):** Source of truth for patients, encounters, reports, vitals (recent), knowledge base metadata/chunks, users, audit logs. Migrations and RLS enforced.
- **Redis:** Cache (vitals thresholds, recent readings), rate limiting, alert queues, session state.
- **pgvector:** Medical literature embeddings for RAG retrieval; stored in Supabase.
- **S3:** Lab reports (PDF/images), audit log archives, exported analytics.

### External Services

- **OpenAI:** Chat completions (symptom analysis, report interpretation), embeddings (medical RAG).
- **Twilio:** SMS alerts for critical/emergency notifications.
- **AWS SES:** Email notifications (reports ready, appointment reminders, shift summaries).
- **AWS S3:** Object storage for reports, recordings, exports.

---

## Cross-Cutting Concerns

- **AuthN/AuthZ:** Supabase Auth + JWT; RBAC (patient, nurse, doctor, lab_tech, admin); least privilege.
- **Encryption:** AES-256 for PHI at rest; TLS 1.3 in transit; encryption key management via AWS Secrets Manager.
- **Observability:** Structured logging (request_id, patient_id — anonymized), metrics (AI accuracy, alert response time, vitals latency), Sentry for errors.
- **Multi-tenancy:** Organization-scoped data with RLS; tenant isolation for all patient data.
- **Medical Safety:** AI never provides definitive diagnoses; all responses include disclaimers; doctor review required for clinical decisions.

---

## Key Flows

### 1. Symptom Analysis Flow

```
Patient opens symptom checker
    -> Types symptoms (text input)
    -> POST /api/v1/symptoms/analyze
    -> symptom_service extracts entities (Medical NLP via GPT-4o)
    -> Urgency classification (Haiku — fast, cheap)
    -> RAG retrieval from medical knowledge base
    -> GPT-4o generates analysis with:
        - Possible conditions (with confidence)
        - Recommended action (self-care / appointment / ER)
        - Medical disclaimer
        - Source citations
    -> Response stored in encounters table
    -> AI decision logged to audit trail
    -> If emergency detected -> trigger alert cascade
```

**Cost per interaction:** ~$0.03-0.08 (Haiku classification: $0.001, GPT-4o analysis: $0.02-0.07, embedding retrieval: $0.002)

### 2. Vitals Monitoring & Alert Flow

```
Vitals data ingested (manual entry or device API)
    -> POST /api/v1/vitals/ingest (batch)
    -> vitals_service stores reading in DB
    -> anomaly_detection_service checks against:
        1. Static thresholds (per patient, per department)
        2. Trend analysis (rolling window deterioration)
        3. Multi-parameter correlation (HR + SpO2 + BP together)
    -> If anomaly detected:
        -> alert_service creates alert (severity: info/warning/critical/emergency)
        -> Notification dispatch:
            - Info: in-app only
            - Warning: in-app + nurse dashboard highlight
            - Critical: SMS to nurse + email to doctor
            - Emergency: SMS to nurse + doctor + emergency team
        -> Alert lifecycle tracked (created -> acknowledged -> resolved)
        -> If not acknowledged in N minutes -> auto-escalate
    -> WebSocket pushes real-time updates to nurse dashboard
```

### 3. Report Intelligence Flow

```
Lab tech uploads report (PDF)
    -> POST /api/v1/reports/upload (multipart)
    -> File stored in S3 -> report_service triggered
    -> PDF parsing + OCR (extract structured values)
    -> AI interpretation (GPT-4o):
        - Value-by-value analysis
        - Abnormal highlighting with clinical significance
        - Comparison to patient history
        - Plain language summary (patient-facing)
        - Detailed analysis (doctor-facing)
    -> Results stored in report_analyses table
    -> Doctor notified (email + in-app)
    -> Patient sees simplified version in portal
    -> Full AI decision chain logged for audit
```

---

## AI/ML Pipeline Architecture

### Models and Cost

| Model | Purpose | Cost per Call | When Used |
|-------|---------|--------------|-----------|
| Claude Haiku | Urgency classification, entity extraction | $0.001 | Every symptom input, every message |
| GPT-4o | Symptom reasoning, report interpretation, clinical decision | $0.02-0.07 | Complex analysis, report review |
| OpenAI Embeddings (text-embedding-3-small) | Medical literature RAG | $0.002/1K tokens | Document ingestion, query retrieval |

### AI Safety Guardrails (Non-Negotiable)

1. **No definitive diagnoses** — All outputs framed as "possible conditions" with confidence scores
2. **Mandatory disclaimers** — Every patient-facing AI response includes medical disclaimer
3. **Doctor review gate** — Critical findings flagged for mandatory doctor review before patient notification
4. **Prompt injection resistance** — Medical context is safety-critical; input sanitization at every boundary
5. **Explainability** — Every AI decision logged with model, input, output, confidence, cost
6. **Confidence thresholds** — Below 60% confidence → escalate to doctor; below 40% → decline to answer

### Dual-LLM Strategy

```
Input -> Haiku (classify: urgency, entity extraction, intent)
           |
           v
      Route by complexity:
           |
      Simple (FAQ, known condition) -> Haiku response ($0.001)
           |
      Complex (novel symptoms, multi-system) -> GPT-4o reasoning ($0.03-0.07)
           |
      Always -> RAG context injection from medical KB
           |
      Output -> Disclaimer + Sources + Confidence Score
```

---

## Key Architectural Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Vitals storage | PostgreSQL (not InfluxDB) | MVP simplicity; Supabase ecosystem; time-series extension available; migrate to TimescaleDB if scale demands |
| RAG vector store | pgvector (Supabase) | Single DB, no additional infra; sufficient for 10K-100K medical documents |
| Real-time vitals | WebSocket (not Kafka) | MVP: polling + WebSocket sufficient for <1000 patients; Kafka only if scaling to hospital chains |
| Encryption | Application-level AES-256 + DB-level TDE | HIPAA requires encryption at rest; application-level for PHI fields, TDE for full disk |
| Alert routing | Redis queue + async workers | Reliable delivery, retry on failure, no message loss |
| Multi-tenancy | organization_id + RLS | Proven pattern; Supabase-native; zero PHI leakage between hospitals |
| AI orchestration | Direct service calls (MVP) → LangGraph (v2) | Keep MVP simple; LangGraph adds complexity only justified at scale |
| Report parsing | GPT-4o vision + PDF text extraction | Vision API handles scanned reports; text extraction for digital PDFs |

---

## Infrastructure

### Docker

- Multi-stage builds for FastAPI (Python) and Next.js (Node)
- `docker-compose.yml` for local dev (backend, frontend, Redis, PostgreSQL)
- No secrets in Docker layers; use environment variables

### AWS (Production)

- **ECS Fargate:** Backend containers (API + workers)
- **ALB:** TLS termination, path-based routing (`/api/*` → FastAPI, `/*` → Next.js)
- **S3:** Report storage, audit archives
- **ElastiCache (Redis):** Cache, alert queues
- **Secrets Manager:** API keys, encryption keys, DB credentials
- **CloudWatch:** Logs, metrics, alarms
- **SES:** Email notifications

### Health Checks

- `GET /health` — Basic health (DB, Redis, external deps)
- `GET /health/detailed` — Component-level status (admin only)
- Used by ALB target groups and ECS task health

---

## Real-Time and Async

- **WebSocket:** Live vitals dashboard, real-time alerts, patient chat.
- **Redis Queue:** Alert processing, notification dispatch, report analysis (async jobs).
- **Workers:** Background tasks for report parsing, RAG ingestion, analytics aggregation, scheduled alert checks.

---

## References

- **PRD:** docs/PRD.md
- **API:** docs/API_SPEC.md
- **Data model:** docs/DB_SCHEMA.md
- **Deployment:** docs/DEPLOYMENT.md
