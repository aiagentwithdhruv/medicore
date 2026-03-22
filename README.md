# MediCore — AI Medical Assistant & Patient Monitoring System | by AiwithDhruv

> Production-grade AI platform for symptom analysis, real-time vitals monitoring, medical report intelligence, and clinical decision support — built for hospitals, clinics, and telemedicine providers.

<!-- ![MediCore Dashboard](docs/screenshots/hero.png) -->

---

## What It Does

```
    Patient reports symptoms / Nurse enters vitals / Lab uploads report
         |                          |                        |
         v                          v                        v
    +-----------------------------------------------------------------+
    | 1. AI Symptom Analysis    | Vitals Anomaly      | Report AI     |
    |    (NLP + RAG + GPT-4o)  | Detection (threshold | Interpretation|
    |    -> urgency, possible  | + trend analysis)    | (PDF parse +  |
    |    conditions, action    |                      | GPT-4o vision)|
    +-----------------------------------------------------------------+
         |                          |                        |
         v                          v                        v
    +------------------+   +------------------+   +------------------+
    | Triage: self-care|   | Alert: info /    |   | Doctor review    |
    | / appointment /  |   | warning /        |   | gate -> patient  |
    | ER visit         |   | critical /       |   | sees simplified  |
    |                  |   | emergency        |   | summary          |
    +------------------+   +------------------+   +------------------+
                                    |
                                    v
                           SMS + Email + In-App
                           (Twilio + SES + WebSocket)
```

**Key capabilities:**
- **AI Symptom Checker** — NLP entity extraction, urgency classification, RAG-grounded possible conditions with medical disclaimers
- **Real-Time Vitals Monitoring** — Heart rate, BP, SpO2, temperature with WebSocket dashboards and anomaly detection
- **Medical Report Intelligence** — PDF upload, AI interpretation, abnormal value highlighting, patient/doctor dual summaries
- **Intelligent Alert System** — Multi-level (info → warning → critical → emergency) with auto-escalation and SMS/email/in-app
- **Clinical Decision Support** — Drug interaction checks, dosage validation, ICD-10 code lookup
- **HIPAA-Compliant Audit Trail** — AES-256 PHI encryption, every data access and AI decision logged

---

## Architecture

```mermaid
graph TB
    subgraph Clients
        A[Patient Portal] --> LB
        B[Nurse Dashboard] --> LB
        C[Doctor Portal] --> LB
        D[Admin Panel] --> LB
        E[Lab Interface] --> LB
    end

    LB[AWS ALB / API Gateway]

    subgraph Frontend
        F[Next.js 14 App<br/>Role-Based Routing]
    end

    subgraph Backend
        G[FastAPI Server<br/>REST + WebSocket]
        G --> H[Symptom Service]
        G --> I[Vitals Service]
        G --> J[Alert Service]
        G --> K[Report Service]
        G --> L[RAG Service]
        G --> M[Clinical Service]
        G --> N[Audit Service]
    end

    subgraph AI Pipeline
        H --> O[Haiku - Classification<br/>$0.001/call]
        H --> P[GPT-4o - Reasoning<br/>$0.03/call]
        L --> Q[pgvector RAG<br/>Medical Literature]
        K --> P
    end

    subgraph Data
        R[(Supabase<br/>PostgreSQL + pgvector)]
        S[(Redis<br/>Cache + Alert Queue)]
        T[(AWS S3<br/>Reports + Audit)]
    end

    LB --> F
    LB --> G
    G --> R
    G --> S
    G --> T
    Q --> R
```

---

## Tech Stack

```
+-----------------+--------------------------------------------------+
| Layer           | Technology                                       |
+-----------------+--------------------------------------------------+
| Frontend        | Next.js 14, TypeScript, Tailwind CSS, Recharts   |
| Backend         | Python 3.11+, FastAPI, Pydantic v2, WebSockets   |
| AI/ML           | GPT-4o (reasoning), Haiku (classification)       |
| RAG             | pgvector (Supabase), OpenAI Embeddings            |
| Database        | Supabase (PostgreSQL + pgvector + Auth + RLS)     |
| Cache/Queue     | Redis (vitals cache, alert queue, rate limiting)  |
| Notifications   | Twilio (SMS), AWS SES (email), WebSocket (in-app) |
| Encryption      | AES-256-GCM (PHI at rest), TLS 1.3 (transit)     |
| Storage         | AWS S3 (reports, audit archives)                  |
| Infrastructure  | Docker, AWS ECS Fargate, ALB, CloudWatch, Sentry  |
+-----------------+--------------------------------------------------+
```

---

## ML Pipeline

```mermaid
flowchart LR
    A[Patient Input<br/>symptoms / vitals / report] --> B{Input Type}
    B -->|Symptoms| C[NLP Entity Extraction<br/>Haiku - $0.001]
    B -->|Vitals| D[Threshold Check<br/>+ Trend Analysis]
    B -->|Report PDF| E[PDF Parse + OCR<br/>+ Value Extraction]

    C --> F[Urgency Classification<br/>emergency/urgent/routine/self-care]
    F --> G[RAG Retrieval<br/>pgvector - Medical KB]
    G --> H[GPT-4o Reasoning<br/>$0.03-0.07/call]

    D --> I{Anomaly?}
    I -->|Yes| J[Alert Engine<br/>severity + routing]
    I -->|No| K[Store + Dashboard]

    E --> L[GPT-4o Interpretation<br/>abnormals + trends + summary]
    L --> M[Doctor Review Gate]

    H --> N[Response + Disclaimer<br/>+ Source Citations]
    J --> O[SMS / Email / In-App<br/>Auto-Escalation]
    M --> P[Patient Summary<br/>after doctor validates]
```

**AI Cost Optimization (Dual-LLM Strategy):**

| Model | Purpose | Cost/Call | When Used |
|-------|---------|----------|-----------|
| Claude Haiku | Urgency classification, entity extraction | ~$0.001 | Every symptom input |
| GPT-4o | Medical reasoning, report interpretation | ~$0.03-0.07 | Complex analysis only |
| OpenAI Embeddings | Medical literature RAG retrieval | ~$0.002/1K tokens | Ingestion + queries |

**Total cost per patient interaction: < $0.10**

---

## Screenshots

<!-- Add screenshots after deploying -->
<!-- ![Patient Symptom Checker](docs/screenshots/symptoms.png) -->
<!-- ![Nurse Vitals Dashboard](docs/screenshots/vitals-dashboard.png) -->
<!-- ![Doctor Report Review](docs/screenshots/report-review.png) -->
<!-- ![Alert Management](docs/screenshots/alerts.png) -->
<!-- ![Admin Panel](docs/screenshots/admin.png) -->

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- Docker & Docker Compose
- Supabase account (free tier works)
- OpenAI API key

### Run with Docker (Recommended)

```bash
# Clone
git clone https://github.com/aiagentwithdhruv/medicore.git
cd medicore

# Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit .env files with your API keys

# Start everything
docker-compose up -d

# Backend: http://localhost:8000
# Frontend: http://localhost:3000
# API docs: http://localhost:8000/docs
```

### Run Locally (Development)

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Add your keys
uvicorn app.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
cp .env.example .env  # Add your keys
npm run dev

# Redis (separate terminal)
docker run -p 6379:6379 redis:7-alpine

# Supabase migrations
supabase db push
```

### Environment Variables

```bash
# Required
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
DATABASE_URL=postgresql://...
OPENAI_API_KEY=sk-...
ENCRYPTION_KEY=your-32-char-encryption-key
JWT_SECRET=your-jwt-secret
REDIS_URL=redis://localhost:6379

# Optional (for full functionality)
TWILIO_ACCOUNT_SID=AC...        # SMS alerts
TWILIO_AUTH_TOKEN=...
TWILIO_FROM_NUMBER=+1...
AWS_S3_BUCKET=medicore-reports   # Report storage
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=ap-south-1
```

---

## Project Structure

```
medicore/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app entry
│   │   ├── core/
│   │   │   ├── config.py           # Settings (pydantic-settings)
│   │   │   ├── security.py         # Auth, JWT, RBAC (5 roles)
│   │   │   ├── encryption.py       # AES-256-GCM PHI encryption
│   │   │   ├── exceptions.py       # Centralized error handling
│   │   │   └── middleware.py       # CORS, logging, request tracing
│   │   ├── routes/                 # 13 route modules (thin)
│   │   │   ├── auth.py             # Login, signup, refresh
│   │   │   ├── patients.py         # Patient CRUD + history + consent
│   │   │   ├── symptoms.py         # AI symptom analysis
│   │   │   ├── vitals.py           # Vitals ingest + WebSocket
│   │   │   ├── alerts.py           # Alert lifecycle management
│   │   │   ├── reports.py          # Report upload + AI analysis
│   │   │   ├── knowledge.py        # Medical KB management
│   │   │   ├── clinical.py         # Drug interactions, dosage
│   │   │   ├── admin.py            # Users, departments, config
│   │   │   ├── analytics.py        # Dashboard metrics
│   │   │   ├── audit.py            # Audit trail queries
│   │   │   ├── notifications.py    # Notification management
│   │   │   └── health.py           # Health checks
│   │   ├── services/               # 12 service modules (business logic)
│   │   ├── repositories/           # 9 repo modules (Supabase queries)
│   │   ├── schemas/                # 13 Pydantic v2 schema modules
│   │   ├── integrations/           # OpenAI, Supabase, Redis, S3, Twilio, SES
│   │   ├── workers/                # Async: report parsing, KB ingestion
│   │   └── tests/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── app/
│   │   ├── (auth)/                 # Login, signup
│   │   ├── (patient)/              # Symptoms, reports, history
│   │   ├── (nurse)/                # Vitals dashboard, patients, alerts
│   │   ├── (doctor)/               # Dashboard, patients, reports, alerts
│   │   ├── (lab)/                  # Report upload, reports list
│   │   └── (admin)/                # Analytics, users, departments, KB, settings
│   ├── components/
│   │   ├── ui/                     # Button, Card, Input, Badge, Modal, Table
│   │   ├── layout/                 # Sidebar, Header, Footer, AppShell
│   │   ├── vitals/                 # VitalsCard, VitalsChart, VitalsDashboard
│   │   ├── alerts/                 # AlertBanner, AlertList, AlertDetail
│   │   ├── symptoms/               # SymptomChecker, ConditionCard, UrgencyBadge
│   │   ├── reports/                # ReportUploader, ReportAnalysis, AbnormalHighlight
│   │   └── patients/               # PatientCard, PatientTimeline, MedicalHistory
│   ├── hooks/                      # useAuth, useWebSocket, useVitals, useAlerts
│   ├── lib/                        # API client, utils, constants, Supabase
│   ├── services/                   # Auth, patients, vitals, alerts, reports, symptoms
│   ├── types/                      # TypeScript type definitions
│   ├── package.json
│   └── Dockerfile
├── supabase/
│   └── migrations/                 # 12 SQL migration files
│       ├── 00001_create_enums.sql          # 24 PostgreSQL enums
│       ├── 00002_create_core_tables.sql    # orgs, users, departments, patients
│       ├── 00003_create_vitals_tables.sql  # vitals_readings, thresholds
│       ├── 00004_create_alerts_tables.sql  # alerts, alert_notifications
│       ├── 00005_create_reports_tables.sql # medical_reports, report_analyses
│       ├── 00006_create_symptoms_table.sql # symptom_analyses
│       ├── 00007_create_knowledge_tables.sql # pgvector + RAG tables
│       ├── 00008_create_clinical_tables.sql  # drug_interaction_checks
│       ├── 00009_create_audit_tables.sql   # audit_logs, ai_decision_logs, consent
│       ├── 00010_create_supporting_tables.sql # notifications, api_keys
│       ├── 00011_enable_rls.sql            # Row Level Security policies
│       └── 00012_create_updated_at_trigger.sql # Auto-update triggers
├── docs/
│   ├── PRD.md                      # Product requirements (16 modules)
│   ├── ARCHITECTURE.md             # System architecture + data flows
│   ├── API_SPEC.md                 # 50+ endpoints specification
│   ├── DB_SCHEMA.md                # 20+ tables, enums, RLS
│   └── DEPLOYMENT.md              # Docker, AWS, CI/CD
├── docker-compose.yml
├── CLAUDE.md                       # AI coding instructions
└── PROMPT.md                       # Continuation prompt for AI assistants
```

---

## API Endpoints

### Core APIs (50+ endpoints)

```
+---------+------------------------------------+----------------------------------+
| Method  | Endpoint                           | Description                      |
+---------+------------------------------------+----------------------------------+
| POST    | /api/v1/auth/login                 | Authenticate user                |
| POST    | /api/v1/auth/signup                | Register new user                |
| GET     | /api/v1/auth/me                    | Current user profile             |
+---------+------------------------------------+----------------------------------+
| GET     | /api/v1/patients                   | List patients (filtered)         |
| POST    | /api/v1/patients                   | Register patient                 |
| GET     | /api/v1/patients/{id}/history      | Medical history                  |
| GET     | /api/v1/patients/{id}/timeline     | Unified patient timeline         |
+---------+------------------------------------+----------------------------------+
| POST    | /api/v1/symptoms/analyze           | AI symptom analysis              |
| GET     | /api/v1/symptoms/history/{id}      | Analysis history                 |
+---------+------------------------------------+----------------------------------+
| POST    | /api/v1/vitals/ingest              | Submit vitals (batch)            |
| GET     | /api/v1/vitals/{id}/latest         | Latest vitals snapshot           |
| GET     | /api/v1/vitals/{id}/trends         | Vitals trend analysis            |
| WS      | /ws/vitals/dashboard               | Live multi-patient vitals        |
+---------+------------------------------------+----------------------------------+
| GET     | /api/v1/alerts                     | List alerts (filtered)           |
| POST    | /api/v1/alerts/{id}/acknowledge    | Acknowledge alert                |
| POST    | /api/v1/alerts/{id}/resolve        | Resolve alert                    |
| POST    | /api/v1/alerts/{id}/escalate       | Escalate alert                   |
+---------+------------------------------------+----------------------------------+
| POST    | /api/v1/reports/upload             | Upload lab report (PDF)          |
| GET     | /api/v1/reports/{id}/detail        | Report + AI analysis             |
| PATCH   | /api/v1/reports/{id}/review        | Doctor reviews AI analysis       |
+---------+------------------------------------+----------------------------------+
| POST    | /api/v1/clinical/drug-interactions | Check drug interactions          |
| POST    | /api/v1/clinical/dosage-check      | Validate medication dosage       |
+---------+------------------------------------+----------------------------------+
| POST    | /api/v1/knowledge/search           | RAG search medical KB            |
| GET     | /api/v1/analytics/dashboard        | System analytics                 |
| GET     | /api/v1/audit/ai-decisions         | AI decision audit trail          |
| GET     | /api/v1/health                     | System health check              |
+---------+------------------------------------+----------------------------------+
```

Full API specification with request/response schemas: [`docs/API_SPEC.md`](docs/API_SPEC.md)

---

## Role-Based Access (5 Portals)

| Role | Portal | What They Can Do |
|------|--------|-----------------|
| **Patient** | `/patient/*` | Submit symptoms, view reports, medical history, appointments |
| **Nurse** | `/nurse/*` | Monitor vitals dashboard, manage alerts, record observations |
| **Doctor** | `/doctor/*` | Review AI analysis, validate reports, manage treatment plans |
| **Lab Tech** | `/lab/*` | Upload lab reports, link results to patients |
| **Admin** | `/admin/*` | System config, user management, KB, analytics, compliance |

---

## Medical Safety & Compliance

### AI Safety Guardrails (Non-Negotiable)

| Rule | Implementation |
|------|---------------|
| No definitive diagnoses | AI outputs framed as "possible conditions" with confidence scores |
| Mandatory disclaimers | Every patient-facing AI response includes medical disclaimer |
| Doctor review gate | Critical findings flagged for mandatory doctor review |
| Confidence thresholds | Below 60% → escalate to doctor; below 40% → decline to answer |
| Prompt injection defense | Input sanitization at every boundary (medical safety critical) |
| Full explainability | Every AI decision logged: model, input, output, confidence, cost |

### HIPAA Compliance

- **PHI Encryption**: AES-256-GCM at application level for all patient data fields
- **Data in Transit**: TLS 1.3 enforced
- **Audit Trail**: Complete log of every data access and AI decision (7-year retention)
- **Multi-Tenant Isolation**: `organization_id` scoping + PostgreSQL RLS policies
- **Consent Management**: Patient consent tracked for data sharing, AI interaction, research
- **Role-Based Access**: 5-level RBAC enforced at API layer + database level

---

## Alert Escalation System

```
Vitals Anomaly Detected
         |
    +----+----+
    |         |
  Info     Warning ──── (15 min) ──── Auto-escalate to Critical
    |         |
  In-app   In-app + Nurse Dashboard
              |
          Critical ──── (5 min) ──── Auto-escalate to Emergency
              |
         SMS (nurse) + Email (doctor) + In-app
              |
          Emergency ──── (2 min) ──── Page on-call team
              |
         SMS (nurse + doctor + emergency team) + In-app broadcast
```

---

## Database Schema

**20+ tables** with multi-tenant isolation:

| Category | Tables |
|----------|--------|
| **Core** | organizations, users, departments, patients, medical_history, encounters |
| **Vitals** | vitals_readings, vitals_thresholds |
| **Alerts** | alerts, alert_notifications |
| **Reports** | medical_reports, report_analyses |
| **AI** | symptom_analyses, drug_interaction_checks |
| **RAG** | knowledge_collections, knowledge_documents, knowledge_chunks (pgvector) |
| **Audit** | audit_logs, ai_decision_logs, consent_records |
| **Support** | notifications, notification_preferences, api_keys |

**24 PostgreSQL enums** for type safety. **RLS policies** on every table. Full schema: [`docs/DB_SCHEMA.md`](docs/DB_SCHEMA.md)

---

## Deployment

```mermaid
graph LR
    A[GitHub Push] --> B[GitHub Actions]
    B --> C[Lint + Test]
    C --> D[Docker Build]
    D --> E[Push to ECR]
    E --> F[Deploy to ECS Fargate]
    F --> G[ALB Health Check]
    G --> H[medicore.aiwithdhruv.com]
```

**Production stack:** AWS ECS Fargate + ALB + S3 + ElastiCache + Secrets Manager + CloudWatch

Full deployment guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

---

## Key Learnings

> 1. **Dual-LLM saves 95% on AI costs** — Haiku at $0.001/call handles classification; GPT-4o at $0.03/call only for complex reasoning. Total < $0.10/interaction.
> 2. **PostgreSQL handles time-series fine at MVP scale** — No need for InfluxDB/TimescaleDB until >1M readings/day. Composite indexes + partitioning is enough.
> 3. **RLS is the last line of defense** — Even if application code has a bug, database-level tenant isolation prevents PHI leakage between hospitals.
> 4. **Medical AI needs guardrails at every layer** — Input sanitization, confidence thresholds, mandatory disclaimers, doctor review gates. One missed guardrail = one lawsuit.
> 5. **Alert fatigue kills alerting systems** — Smart grouping, false positive tracking, and auto-tuning thresholds are essential for nurse adoption.

---

## Social Snippets

### LinkedIn Post Draft
```
Just shipped MediCore -- a production-grade AI Medical Assistant with real-time patient monitoring.

What it does:
- AI symptom analysis with medical RAG (grounded in clinical guidelines)
- Real-time vitals monitoring with anomaly detection + alert escalation
- Medical report intelligence (PDF -> AI interpretation -> doctor review)
- Drug interaction checks + clinical decision support
- Full HIPAA compliance (AES-256 encryption, audit trail, consent management)

The architecture:
- Dual-LLM: Haiku ($0.001) for classification, GPT-4o ($0.03) for reasoning
- 5 role-based portals (patient, nurse, doctor, lab, admin)
- WebSocket vitals dashboards + SMS/email alert cascade
- PostgreSQL + pgvector for medical literature RAG

176 files. 20+ database tables. 50+ API endpoints. 12 SQL migrations.

Built as part of Euron's Zero-to-Production AI Product Engineering course.

Full code: github.com/aiagentwithdhruv/medicore

#AI #Healthcare #MedicalAI #ProductEngineering #AiwithDhruv
```

### Twitter/X Thread Draft
```
1/ Just built a production AI Medical Assistant from scratch.

Not a tutorial. Not a notebook. A real system for hospitals.

Here's the architecture:

2/ Dual-LLM cost optimization:
- Haiku: $0.001/call (urgency classification)
- GPT-4o: $0.03/call (medical reasoning)
- Total: < $0.10/patient interaction

3/ 5 role-based portals:
- Patient: symptom checker + reports
- Nurse: real-time vitals dashboard
- Doctor: AI report review + alerts
- Lab: report upload
- Admin: system config + analytics

4/ Medical safety guardrails:
- No definitive diagnoses (always "possible conditions")
- Doctor review gate before patient sees critical findings
- AES-256 PHI encryption + full audit trail
- Prompt injection defense (medical = safety critical)

5/ Code: github.com/aiagentwithdhruv/medicore

176 files | FastAPI + Next.js + Supabase + pgvector
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [`docs/PRD.md`](docs/PRD.md) | Product requirements — 16 modules, user flows, pricing |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System architecture, data flows, AI pipeline |
| [`docs/API_SPEC.md`](docs/API_SPEC.md) | Full API specification — 50+ endpoints |
| [`docs/DB_SCHEMA.md`](docs/DB_SCHEMA.md) | Database schema — 20+ tables, RLS, enums |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Docker, AWS ECS, CI/CD, monitoring |
| [`CLAUDE.md`](CLAUDE.md) | AI coding instructions for the repository |

---

## Credits

Built during [Euron's Zero-to-Production: AI Product Engineering](https://euron.one/course/zero-to-production-ai-product-engineering) course.

Production-grade implementation by [@AiwithDhruv](https://github.com/aiagentwithdhruv).

---

## License

MIT
