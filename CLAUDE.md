# CLAUDE.md — MediCore

> Last updated: 2026-03-22

You are the principal architect and senior software engineer for this repository.

## Project Identity

**Product Name:** MediCore (Euron Course Project P5)
**GitHub:** `aiagentwithdhruv/medicore`
**Subdomain:** medicore.aiwithdhruv.com
**Type:** AI-powered medical assistant & patient monitoring SaaS platform
**MVP Goal:** Ship a functional web-based medical platform with AI symptom analysis (RAG), real-time vitals monitoring, intelligent alerts, report intelligence, and role-based portals (patient, nurse, doctor, admin, lab).
**Full Vision:** 16-module healthcare platform with voice interaction, EHR/EMR integration, wearable IoT ingestion, and multi-language support. See `docs/PRD.md`.
**Target Customers:** Hospitals, clinics, telemedicine platforms, health startups (India market focus).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14+, TypeScript, Tailwind CSS |
| Backend | Python 3.11+, FastAPI, Pydantic v2 |
| Database | Supabase (PostgreSQL + pgvector) |
| Cache/Queue | Redis |
| AI | OpenAI API (GPT-4o for reasoning, Haiku for classification) |
| AI Orchestration | LangGraph (multi-agent, typed state, supervisor) — post-MVP |
| Auth | Supabase Auth + JWT, RBAC |
| Deployment | Docker, AWS (ECS Fargate, ALB, S3) |
| Notifications | Twilio (SMS) + AWS SES (email) |
| Encryption | AES-256 (PHI at rest) + TLS 1.3 (transit) |

**Cost Targets:** AI per interaction < $0.10 | Haiku classification $0.001 | GPT-4o reasoning $0.02-0.07

---

## MVP Scope — What to Build NOW

### INCLUDE in MVP (Phase 1)

1. **Auth & RBAC** — Login/signup, role-based access (patient, nurse, doctor, lab_tech, admin), JWT via Supabase Auth
2. **Symptom Analysis Engine** — Medical NLP, urgency classification, possible conditions with disclaimers, RAG-grounded
3. **Medical Report Intelligence** — PDF upload, AI interpretation, abnormal highlighting, patient/doctor summaries
4. **Real-Time Vitals Monitoring** — Vitals ingestion, time-series storage, WebSocket dashboard, trend visualization
5. **AI-Powered Alert System** — Anomaly detection, multi-level alerts, SMS/email/in-app, escalation tracking
6. **Medical RAG Knowledge Base** — Clinical guidelines ingestion, chunking, embedding, evidence-based retrieval
7. **Patient Management** — Registration, medical history, encounters, consent management
8. **Clinical Decision Support** — Drug interaction checks, dosage validation, ICD-10 lookup
9. **Secure Audit & Compliance** — Full audit trail, PHI encryption, AI decision logging
10. **Analytics Dashboard** — Alert metrics, AI performance, department workload, compliance reports
11. **Admin Panel** — User/department management, AI config, alert thresholds, KB management
12. **Notification System** — Multi-channel (SMS, email, in-app), preferences, quiet hours

### EXCLUDE from MVP (Post-launch — see docs/PRD.md)

- Voice-based patient interaction
- EHR/EMR integration (HL7 FHIR)
- Wearable device data ingestion (IoT)
- Multi-language support
- Mobile native app (iOS/Android)
- Insurance management
- Developer SDK/APIs
- Early Warning Score (NEWS2) calculation
- IP allowlisting for admin
- Custom ML model training per hospital

---

## Key Docs (Read Before Coding)

- `docs/PRD.md` — Product requirements (16 modules), user flows, milestones, pricing
- `docs/ARCHITECTURE.md` — Layers, data flow, key decisions
- `docs/API_SPEC.md` — 13 API sections, endpoints, schemas, error responses
- `docs/DB_SCHEMA.md` — 20+ tables, indexes, RLS policies, enums
- `docs/DEPLOYMENT.md` — Docker, AWS, CI/CD, HIPAA compliance

---

## Architecture Overview

```
Clients: Doctor Portal + Nurse Dashboard + Patient Portal + Admin + Lab
              |
         ALB / API Gateway
              |
    +---------+---------+
    |                   |
Next.js App        FastAPI Backend
(Role-based)       (REST + WebSocket)
    |                   |
    |          Services Layer
    |          (Symptom Analysis, Report Intel,
    |           Vitals Monitor, Alert Engine,
    |           RAG/Knowledge, Patient Mgmt,
    |           Clinical Decision, Audit)
    |                   |
    |          Repositories
    |                   |
    +----> Supabase (PostgreSQL + pgvector)
                        |
              Redis (cache, alert queues)
                        |
              OpenAI API (completions, embeddings)
```

**Five portals, one app:**
- **Doctor** (`/doctor/*`): Reports, AI analysis review, critical alerts, treatment
- **Nurse** (`/nurse/*`): Vitals dashboard, alert management, patient observations
- **Patient** (`/patient/*`): Symptom checker, reports, appointments, health history
- **Admin** (`/admin/*`): System config, users, departments, KB, analytics
- **Lab** (`/lab/*`): Report upload, result linking
- Role-based access via middleware; shared component library

---

## LangGraph Agents (4) — Post-MVP

| Agent | Role | Model | Triggers |
|-------|------|-------|----------|
| Triage Agent | Classify urgency, extract symptoms, detect red flags | Haiku | Every symptom input |
| Knowledge Agent | RAG search: clinical guidelines, drug databases, protocols | GPT-4o | After triage classification |
| Report Agent | Parse reports, interpret values, compare history | GPT-4o | On report upload |
| Alert Agent | Evaluate vitals patterns, decide alert level, route notification | Haiku | On vitals anomaly detection |

**State:** `MedicalState(TypedDict)` — patient_id, encounter_id, symptoms, urgency, entities, conditions, confidence, sources, alert_level, ai_cost_usd, errors.

**Key Patterns:**
1. **Dual-LLM Cost Optimization** — Haiku for bulk classification, GPT-4o for reasoning
2. **Medical Safety Guardrails** — No definitive diagnoses, mandatory disclaimers, doctor review gate
3. **Audit Every AI Decision** — Log model, tokens, cost, latency, decision, confidence
4. **PHI Encryption** — Application-level AES-256 for patient data fields

---

## Project Structure

### Backend (`/backend`)

```
backend/
  app/
    main.py                 # FastAPI app entry
    core/
      config.py             # Settings via env vars (pydantic-settings)
      security.py           # Auth, JWT validation, RBAC, encryption
      middleware.py          # CORS, logging, tenant context, PHI headers
      exceptions.py         # Centralized error handling
      encryption.py         # AES-256 PHI encryption utilities
    routes/
      auth.py               # Login, signup, token refresh
      patients.py           # Patient CRUD, history, consent
      symptoms.py           # Symptom analysis (AI)
      vitals.py             # Vitals ingestion, history, WebSocket
      alerts.py             # Alert management, acknowledge, resolve
      reports.py            # Report upload, analysis, review
      knowledge.py          # KB document upload, collections
      clinical.py           # Drug interactions, dosage, ICD-10
      notifications.py      # Notification management, preferences
      admin.py              # User mgmt, departments, AI config
      analytics.py          # Dashboard metrics
      audit.py              # Audit logs, AI decision logs
      health.py             # Health check endpoint
    services/
      symptom_service.py    # Medical NLP + urgency classification
      vitals_service.py     # Vitals processing + trend analysis
      alert_service.py      # Anomaly detection + alert routing
      report_service.py     # Report parsing + AI interpretation
      patient_service.py    # Patient management logic
      knowledge_service.py  # RAG ingestion pipeline
      rag_service.py        # Embedding, retrieval, context assembly
      clinical_service.py   # Drug interactions, dosage checks
      notification_service.py # Multi-channel notification dispatch
      analytics_service.py  # Metrics aggregation
      audit_service.py      # Audit logging
    repositories/
      patient_repo.py
      vitals_repo.py
      alert_repo.py
      report_repo.py
      encounter_repo.py
      knowledge_repo.py
      user_repo.py
      audit_repo.py
      notification_repo.py
    schemas/                # Pydantic request/response schemas
    integrations/
      openai_client.py      # OpenAI API wrapper
      supabase_client.py    # Supabase client init
      redis_client.py       # Redis connection
      twilio_client.py      # Twilio SMS wrapper
      ses_client.py         # AWS SES email wrapper
      s3_client.py          # S3 file operations
    workers/
      report_worker.py      # Async report parsing + analysis
      ingestion_worker.py   # KB document processing
      alert_worker.py       # Alert processing + notification
    tests/
  requirements.txt
  Dockerfile
```

### Frontend (`/frontend`)

```
frontend/
  app/
    layout.tsx              # Root layout
    page.tsx                # Landing / redirect
    (auth)/
      login/page.tsx
      signup/page.tsx
    (patient)/
      symptoms/page.tsx     # Symptom checker
      reports/page.tsx      # My reports
      reports/[id]/page.tsx # Report detail
      history/page.tsx      # Medical history
      appointments/page.tsx # Appointments
    (nurse)/
      dashboard/page.tsx    # Multi-patient vitals dashboard
      patients/page.tsx     # Patient list
      patients/[id]/page.tsx# Patient detail
      alerts/page.tsx       # Alert management
    (doctor)/
      dashboard/page.tsx    # Doctor overview
      patients/page.tsx     # Patient list
      patients/[id]/page.tsx# Patient detail + history
      reports/[id]/page.tsx # Report review + AI analysis
      alerts/page.tsx       # Critical alerts
    (lab)/
      upload/page.tsx       # Report upload
      reports/page.tsx      # Uploaded reports
    (admin)/
      dashboard/page.tsx    # Analytics overview
      users/page.tsx        # User management
      departments/page.tsx  # Department config
      knowledge/page.tsx    # KB document management
      settings/page.tsx     # AI config, alert thresholds
  components/
    ui/                     # Design system primitives (Button, Card, Input, etc.)
    layout/                 # Sidebar, Header, Footer
    vitals/                 # VitalsChart, VitalsCard, VitalsDashboard
    alerts/                 # AlertBanner, AlertList, AlertDetail
    symptoms/               # SymptomChecker, ConditionCard, UrgencyBadge
    reports/                # ReportUploader, ReportAnalysis, AbnormalHighlight
    patients/               # PatientCard, PatientTimeline, MedicalHistory
    admin/                  # UserTable, DepartmentConfig, AIConfigPanel
  hooks/
    useWebSocket.ts         # Vitals + alerts WebSocket hook
    useAuth.ts              # Auth state
    useVitals.ts            # Vitals data fetching
    useAlerts.ts            # Alert data + real-time
  lib/
    api.ts                  # API client (fetch wrapper)
    constants.ts
    utils.ts
    encryption.ts           # Client-side encryption helpers
  services/
    auth.ts
    patients.ts
    vitals.ts
    alerts.ts
    reports.ts
    symptoms.ts
  types/
    index.ts                # Shared TypeScript types
  public/
  tailwind.config.ts
  next.config.ts
  tsconfig.json
  package.json
  Dockerfile
```

---

## Design System — "MediCore" (Healthcare)

### Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| `primary` | `#0EA5E9` | Buttons, links, active states (sky blue — calm, medical) |
| `primary-hover` | `#0284C7` | Hover/active on primary elements |
| `bg` | `#F8FAFC` | Page background |
| `surface` | `#FFFFFF` | Cards, panels, modals |
| `border` | `#E2E8F0` | Card borders, dividers |
| `text-primary` | `#0F172A` | Headings, body text |
| `text-muted` | `#64748B` | Secondary text, captions |
| `success` | `#16A34A` | Normal vitals, resolved alerts |
| `warning` | `#D97706` | Warning alerts, borderline values |
| `error` | `#DC2626` | Critical alerts, emergency, abnormal values |
| `emergency` | `#991B1B` | Emergency alerts (darker red) |

### Alert Color Coding (Medical Standard)

| Severity | Background | Border | Text |
|----------|-----------|--------|------|
| Info | `#EFF6FF` | `#3B82F6` | `#1E40AF` |
| Warning | `#FFFBEB` | `#F59E0B` | `#92400E` |
| Critical | `#FEF2F2` | `#EF4444` | `#991B1B` |
| Emergency | `#991B1B` | `#7F1D1D` | `#FFFFFF` |

---

## Database Schema (MVP subset)

| Table | Purpose |
|-------|---------|
| `organizations` | Multi-tenant hospital/clinic isolation |
| `users` | Staff + patient identity, RBAC |
| `departments` | Hospital departments with vitals thresholds |
| `patients` | Patient records (PHI encrypted) |
| `medical_history` | Conditions, allergies, medications, surgeries |
| `encounters` | Patient visits/encounters |
| `vitals_readings` | Individual vital sign readings (high-volume) |
| `vitals_thresholds` | Per-patient threshold overrides |
| `alerts` | System-generated alerts with lifecycle |
| `alert_notifications` | Notification delivery tracking |
| `medical_reports` | Uploaded lab reports |
| `report_analyses` | AI analysis results for reports |
| `symptom_analyses` | AI symptom analysis results |
| `knowledge_documents` | Medical RAG source documents |
| `knowledge_chunks` | Chunked text + pgvector embeddings |
| `audit_logs` | Complete action audit trail (HIPAA) |
| `ai_decision_logs` | AI-specific decision audit |
| `consent_records` | Patient consent tracking |

Full schema with all tables, indexes, RLS, and enums: see `docs/DB_SCHEMA.md`.

**Conventions:** UUID PKs, timestamptz, organization_id + RLS, enums for types/status/severity/roles, PHI fields encrypted at application level.

---

## API Endpoints (MVP subset)

**Base:** `/api/v1`

| Area | Key Endpoints |
|------|--------------|
| Auth | `POST /auth/login`, `/auth/signup`, `/auth/refresh` |
| Patients | `GET/POST /patients`, `GET /patients/{id}/history`, `POST /patients/{id}/consent` |
| Symptoms | `POST /symptoms/analyze`, `GET /symptoms/history/{patient_id}` |
| Vitals | `POST /vitals/ingest`, `GET /vitals/{patient_id}`, `WebSocket /ws/vitals/dashboard` |
| Alerts | `GET /alerts`, `POST /alerts/{id}/acknowledge`, `POST /alerts/{id}/resolve` |
| Reports | `POST /reports/upload`, `GET /reports/{id}/detail`, `PATCH /reports/{id}/review` |
| Knowledge | `GET/POST /knowledge/documents`, `POST /knowledge/search` |
| Clinical | `POST /clinical/drug-interactions`, `POST /clinical/dosage-check` |
| Admin | `GET/POST /admin/users`, `PATCH /admin/config/ai`, `PATCH /admin/config/alerts` |
| Analytics | `GET /analytics/dashboard`, `GET /analytics/ai-performance` |
| Audit | `GET /audit/logs`, `GET /audit/ai-decisions` |
| Health | `GET /health` |

Full API (13 sections, 50+ endpoints): see `docs/API_SPEC.md`.

---

## Key Flows (MVP)

### 1. Patient submits symptoms
```
Patient opens symptom checker -> POST /symptoms/analyze
-> symptom_service extracts entities (NLP) -> Haiku classifies urgency
-> RAG retrieves medical literature -> GPT-4o generates analysis
-> Possible conditions + disclaimer + sources -> Response to patient
-> AI decision logged to audit trail
```

### 2. Vitals anomaly triggers alert
```
Nurse enters vitals -> POST /vitals/ingest
-> vitals_service stores reading -> anomaly_detection checks thresholds
-> If anomaly: alert_service creates alert -> notification_service dispatches
-> SMS to nurse, email to doctor (if critical)
-> WebSocket pushes to nurse dashboard
```

### 3. Report AI analysis
```
Lab uploads report PDF -> POST /reports/upload -> S3 storage
-> Async worker: parse PDF -> extract values -> GPT-4o interpretation
-> report_analyses created (patient summary + doctor summary)
-> Doctor notified -> reviews and validates
-> Patient sees simplified version
```

---

## Build Order

### Phase 1 — Foundation
1. Project scaffolding (backend + frontend)
2. Supabase setup + migrations (core tables)
3. Auth (login/signup/JWT/RBAC with 5 roles)
4. PHI encryption utilities
5. Health check endpoint
6. Basic layout shell (role-based sidebar, header, routing)

### Phase 2 — Core Medical AI
7. Symptom analysis (NLP + urgency + RAG)
8. Medical knowledge base (upload + ingest + embed)
9. RAG retrieval service
10. Patient management CRUD

### Phase 3 — Vitals & Alerts
11. Vitals ingestion + storage + history
12. Vitals WebSocket dashboard
13. Anomaly detection + alert creation
14. Multi-channel notification dispatch
15. Alert lifecycle (acknowledge + resolve + escalate)

### Phase 4 — Reports & Clinical
16. Report upload + S3 storage
17. AI report interpretation (async worker)
18. Doctor review workflow
19. Drug interaction checks
20. Clinical decision support

### Phase 5 — Polish
21. Analytics dashboard
22. Admin panel (users, departments, AI config)
23. Audit log viewer
24. Error handling, loading states, empty states
25. Tests for critical paths
26. Docker setup + deployment config

---

## Coding Conventions

### Backend (Python/FastAPI)
- **Architecture:** Routes > Services > Repositories (clean layered)
- Routes are thin — validation + dependency injection only
- Business logic in services, DB access through repositories
- Pydantic v2 for all request/response schemas
- Async I/O for all external calls (OpenAI, Supabase, Redis, S3)
- Error response: `{"code": "...", "message": "...", "details": ...}`
- Structured JSON logging with `request_id`, `patient_id` (anonymized)
- Never hardcode secrets
- PHI encrypted before storage, decrypted on retrieval

### Frontend (Next.js/TypeScript)
- App Router (Next.js 14+), TypeScript strict mode
- Small, reusable components; separate presentation from logic
- Handle loading, error, and empty states on every page
- WebSocket for live vitals via `useWebSocket` hook
- Role-based routing middleware
- API calls through centralized `lib/api.ts`

### Medical Safety (Non-Negotiable)
- AI never provides definitive diagnoses
- Every patient-facing AI response includes medical disclaimer
- Critical findings require doctor review before patient notification
- Prompt injection resistance at every boundary
- All AI decisions logged with full chain (input → model → output → confidence → cost)

### Security (Healthcare-Grade)
- No secrets in code, Docker layers, or client bundles
- AES-256 encryption for all PHI fields
- TLS 1.3 for data in transit
- RBAC enforced at API layer
- RLS enabled on all tenant-scoped tables
- Audit trail for every data access
- 7-year audit log retention

### Testing
- Tests for critical behavior: symptom analysis accuracy, alert generation, vitals anomaly detection
- Integration tests for APIs, repositories, and pipelines
- Mock external services (OpenAI, Supabase) in tests
- Cover validation, failure, and edge cases

---

## Environment Variables

```env
# Supabase
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# OpenAI
OPENAI_API_KEY=

# Redis
REDIS_URL=

# AWS S3
AWS_S3_BUCKET=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=

# Twilio
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=

# Security
ENCRYPTION_KEY=
JWT_SECRET=

# App
APP_ENV=development
API_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
```

---

## Development Workflow

1. **Start backend:** `cd backend && uvicorn app.main:app --reload --port 8000`
2. **Start frontend:** `cd frontend && npm run dev`
3. **Start Redis:** `docker run -p 6379:6379 redis:alpine`
4. **Run migrations:** `supabase db push`
5. **Run tests:** `cd backend && pytest` / `cd frontend && npm test`

---

## References

- PRD (16 modules): `docs/PRD.md`
- Architecture: `docs/ARCHITECTURE.md`
- API Spec (13 sections): `docs/API_SPEC.md`
- DB Schema (20+ tables): `docs/DB_SCHEMA.md`
- Deployment: `docs/DEPLOYMENT.md`
