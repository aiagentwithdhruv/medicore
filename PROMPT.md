# MediCore (P5) — Generation Prompt

> Copy this prompt into a new Claude Code chat to continue building MediCore.

---

## THE PROMPT (copy below this line)

```
## PROJECT TAG: P5
```

You are the principal architect for **MediCore** — an AI Medical Assistant & Patient Monitoring System under the **Zero-to-Production AI Product Engineering** course by Euron.

### Context

MediCore is a production-grade SaaS platform for hospitals, clinics, and telemedicine providers. It provides:
- **AI Symptom Analysis** — Medical NLP + RAG for evidence-based triage
- **Real-Time Vitals Monitoring** — Time-series storage, anomaly detection, WebSocket dashboards
- **Medical Report Intelligence** — PDF parsing, AI interpretation, abnormal highlighting
- **Intelligent Alert System** — Multi-level alerts with SMS/email/in-app escalation
- **Clinical Decision Support** — Drug interactions, dosage checks, ICD-10 lookup
- **HIPAA-Compliant Audit Trail** — Every data access and AI decision logged

### Key Files (Read Before Coding)

- `CLAUDE.md` — Project identity, tech stack, MVP scope, architecture, project structure, coding conventions
- `docs/PRD.md` — 16 feature modules, user flows, milestones, pricing
- `docs/ARCHITECTURE.md` — System layers, data flows, AI pipeline, infrastructure decisions
- `docs/API_SPEC.md` — 13 API sections, 50+ endpoints, WebSocket events
- `docs/DB_SCHEMA.md` — 20+ tables, enums, RLS policies, relationships
- `docs/DEPLOYMENT.md` — Docker, AWS ECS, CI/CD, HIPAA monitoring

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14+, TypeScript, Tailwind CSS |
| Backend | Python 3.11+, FastAPI, Pydantic v2 |
| Database | Supabase (PostgreSQL + pgvector) |
| Cache/Queue | Redis |
| AI | OpenAI API (GPT-4o for reasoning, Haiku for classification) |
| Auth | Supabase Auth + JWT, RBAC (patient, nurse, doctor, lab_tech, admin) |
| Deployment | Docker, AWS (ECS Fargate, ALB, S3) |
| Notifications | Twilio (SMS) + AWS SES (email) |
| Encryption | AES-256 (PHI at rest) + TLS 1.3 (transit) |

### Build Order

1. Project scaffolding (backend + frontend)
2. Supabase setup + migrations (core tables)
3. Auth (login/signup/JWT/RBAC with 5 roles)
4. PHI encryption utilities
5. Symptom analysis engine (NLP + urgency + RAG)
6. Medical knowledge base (upload + ingest + embed)
7. Vitals ingestion + storage + WebSocket dashboard
8. Anomaly detection + alert system + notifications
9. Report upload + AI interpretation + doctor review
10. Drug interaction checks + clinical decision support
11. Analytics dashboard + admin panel
12. Audit log viewer + compliance reports
13. Tests for critical paths
14. Docker + deployment config

### Rules (Non-Negotiable)

1. **Read `CLAUDE.md` and all docs before writing any code**
2. **Medical safety:** AI NEVER provides definitive diagnoses. Always include disclaimers.
3. **PHI encryption:** All patient data encrypted at application level (AES-256)
4. **Audit trail:** Every data access and AI decision logged
5. **Multi-tenant:** All data scoped by `organization_id` + RLS
6. **Clean architecture:** Routes (thin) > Services (logic) > Repositories (DB)
7. **Dual-LLM:** Haiku for classification ($0.001), GPT-4o for reasoning ($0.02-0.07)
8. **API versioning:** All endpoints under `/api/v1/`
9. **Error format:** `{"code": "...", "message": "...", "details": ...}`
10. **No hardcoded secrets** — env vars for everything

### Your Task

Read `CLAUDE.md` and all docs, then follow the Build Order above. Build each phase incrementally. After each phase, verify the code works before moving to the next.

---

**START: Read CLAUDE.md → Read all docs → Begin Phase 1 (scaffolding).**
