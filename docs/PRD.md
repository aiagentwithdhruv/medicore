# Product Requirements Document — MediCore

## Product Name
MediCore — AI Medical Assistant & Patient Monitoring System

## Problem
Hospitals and clinics handle thousands of patient interactions daily — symptom triage, lab report interpretation, vitals monitoring, and follow-up scheduling. Current systems are fragmented: nurses manually check vitals every 4-6 hours (missing critical deterioration windows), doctors spend 15-20 minutes per patient interpreting reports that AI could summarize in seconds, and patients wait hours for basic symptom guidance.

**The cost problem:**
- Average ER visit for non-emergency: $1,200-$2,750 (could be triaged by AI)
- Nurse overtime for manual vitals monitoring: $45-75/hour per shift
- Missed critical deterioration events cost hospitals $50K-$500K per adverse event (lawsuits, readmission penalties)
- Doctor time spent on routine report interpretation: 30-40% of working hours
- Indian healthcare context: 1 doctor per 1,456 people (WHO recommends 1:1,000) — AI augmentation is essential

## Core Users

| User | Role |
|------|------|
| Patient | Submits symptoms, views reports, receives AI-guided insights, monitors own vitals |
| Nurse | Monitors patient vitals dashboard, responds to AI-triggered alerts, records observations |
| Doctor | Reviews AI-analyzed reports, validates diagnoses, manages treatment plans, receives critical alerts |
| Hospital Admin | Configures system, manages staff, views analytics, compliance oversight |
| Lab Technician | Uploads lab reports, links results to patients |

## Core Modules (16 Feature Areas)

### 1. Symptom Analysis Engine
- Natural language symptom input (text + voice)
- Medical NLP entity extraction (symptoms, duration, severity, body location)
- Differential diagnosis suggestions (NEVER definitive — always "possible conditions")
- Urgency classification (emergency/urgent/routine/self-care)
- Follow-up question generation (adaptive symptom tree)
- Red flag detection (chest pain + shortness of breath = immediate alert)
- Medical disclaimer on every AI response

### 2. Medical Report Intelligence
- Lab report upload and parsing (PDF, images via OCR)
- Automated report interpretation (blood work, imaging, pathology)
- Abnormal value highlighting with clinical significance
- Trend analysis across multiple reports (e.g., HbA1c over 6 months)
- Patient-friendly explanations (plain language summaries)
- Doctor-facing detailed analysis with references
- Report comparison (current vs previous)

### 3. Real-Time Vitals Monitoring
- Continuous vitals ingestion (heart rate, BP, SpO2, temperature, respiratory rate)
- Time-series storage and visualization
- Configurable threshold alerts per patient (age, condition-specific)
- Early Warning Score (EWS) calculation — **v2**
- Trend detection (gradual deterioration vs sudden spike)
- Multi-patient dashboard for nurses
- Historical vitals timeline

### 4. AI-Powered Alert System
- Anomaly detection on vitals streams (statistical + ML-based)
- Multi-level alerts (info, warning, critical, emergency)
- Alert routing (nurse for warning, doctor for critical, emergency team for life-threatening)
- SMS + email + in-app push notifications
- Alert acknowledgment and escalation tracking
- False positive management and threshold tuning
- Alert fatigue prevention (smart grouping, priority ranking)

### 5. Medical RAG Knowledge Base
- Medical literature indexing (clinical guidelines, drug databases, PubMed abstracts)
- Evidence-based response grounding with source citations
- Drug interaction checking
- Dosage reference lookup
- ICD-10 code suggestion based on symptoms/diagnosis
- Tenant-specific protocol documents (hospital SOPs)
- Chunk metadata: source, publication date, evidence level, specialty

### 6. Patient Management
- Patient registration and profile management
- Medical history tracking (conditions, allergies, medications, surgeries)
- Appointment scheduling and reminders
- Visit notes and encounter records
- Family medical history
- Insurance information management — **v2**
- Patient consent management (data sharing, AI interaction)

### 7. Voice-Based Patient Interaction — **v2**
- Voice symptom input (speech-to-text)
- AI voice responses (text-to-speech)
- Multi-language support (Hindi, English, regional)
- Consent-based recording
- Voice-to-structured-data extraction
- Elderly/accessibility-friendly interface

### 8. Clinical Decision Support
- Treatment protocol suggestions based on diagnosis
- Drug-drug interaction warnings
- Allergy cross-reference alerts
- Age/weight-based dosage calculations
- Clinical guideline references with evidence levels
- AI confidence scoring on every recommendation

### 9. Secure Audit & Compliance
- HIPAA-compliant data handling (encryption at rest + transit)
- Complete audit trail for every data access and AI decision
- PHI (Protected Health Information) access logging
- Role-based access control (patient, nurse, doctor, admin, lab tech)
- Data retention policies per regulation
- Consent management and tracking
- AI decision explainability logs

### 10. Analytics & Reporting Dashboard
- Patient outcome tracking
- Alert response time metrics
- AI accuracy metrics (symptom analysis, report interpretation)
- Department-wise workload analytics
- Vitals trend reports per patient/ward
- Cost savings analysis (AI vs manual)
- Compliance audit reports

### 11. Notification & Communication
- Multi-channel alerts (SMS via Twilio, email via SES, in-app push)
- Doctor-patient secure messaging
- Shift handoff summaries (AI-generated)
- Discharge instructions (AI-generated, doctor-reviewed)
- Follow-up reminders
- Emergency broadcast to care team

### 12. Integration Layer — **v2**
- EHR/EMR integration (HL7 FHIR standard)
- Lab Information System (LIS) integration
- Pharmacy system integration
- Billing system integration
- Wearable device data ingestion (IoT)
- Third-party telemedicine platforms

### 13. Admin Panel
- User and role management
- Department and ward configuration
- AI model configuration (thresholds, disclaimers, model selection)
- Knowledge base management (upload protocols, guidelines)
- System monitoring and health checks
- API key management
- Alert threshold configuration per department

### 14. Security Layer
- AES-256 encryption for PHI at rest
- TLS 1.3 for data in transit
- Prompt injection resistance (medical safety critical)
- Input sanitization and validation
- Rate limiting per role
- Session management with timeout
- IP allowlisting for admin access — **v2**

### 15. Observability & Monitoring
- Structured logging (JSON) with request_id/trace_id
- AI response monitoring (accuracy, hallucination rate, confidence)
- Latency monitoring (p50, p95, p99)
- Error tracking (Sentry integration)
- Token usage and LLM cost tracking per tenant
- Health endpoints for every service
- Clinical accuracy metrics dashboard

### 16. Developer APIs — **v2**
- Patient data API (scoped, consent-gated)
- Vitals streaming API
- Report analysis API
- Alert configuration API
- Webhook support for external integrations
- SDK for EHR vendors

## Success Criteria
- Symptom urgency classification accuracy > 90%
- Vitals anomaly detection sensitivity > 95% (minimize false negatives — patient safety)
- Alert response time < 2 minutes for critical alerts
- Report interpretation accuracy > 85% (validated by doctors)
- AI cost per patient interaction < $0.10
- Zero PHI data leakage between tenants
- 99.9% uptime for vitals monitoring
- Full audit trail for 100% of AI decisions

## Scope: v1 vs v2

### v1 (MVP — 12 weeks)
Modules 1-6, 8-11, 13-15 (core features within each). Channels: web dashboard, API.

### v2 (Post-launch)
- Voice-based patient interaction (module 7)
- EHR/EMR integrations (module 12)
- Multi-language support
- Wearable device data ingestion
- Insurance management
- Developer SDK and APIs (module 16)
- Early Warning Score (NEWS2) calculation
- Mobile native app (iOS/Android)
- IP allowlisting for admin
- Custom ML model training per hospital

## User Flows

### 1. Patient Symptom Check
1. Patient logs in → opens symptom checker
2. Types or speaks symptoms ("I've had a headache for 3 days, with nausea")
3. AI extracts entities (headache, 3 days, nausea) → asks follow-up questions
4. AI classifies urgency → retrieves relevant medical literature (RAG)
5. AI provides possible conditions with confidence scores + disclaimers
6. System recommends: self-care / schedule appointment / visit ER
7. Interaction logged to audit trail with full AI decision chain

### 2. Doctor Reviews AI-Analyzed Report
1. Lab uploads report (PDF) → system parses and extracts values
2. AI interprets results: highlights abnormals, compares to history, suggests significance
3. Doctor receives notification → opens report in dashboard
4. Sees AI summary + detailed analysis + source references
5. Doctor validates/modifies → marks as reviewed
6. Patient receives simplified summary in their portal
7. AI decision and doctor review both logged for compliance

### 3. Nurse Monitors Vitals Dashboard
1. Nurse logs in → sees multi-patient vitals dashboard
2. Real-time vitals stream (HR, BP, SpO2, temp) with trend lines
3. System detects anomaly (SpO2 dropping from 96% to 91% over 30 min)
4. Alert fires: warning → nurse dashboard + SMS
5. Nurse acknowledges alert → checks patient → updates status
6. If no acknowledgment in 5 min → escalate to doctor (critical alert)
7. Full alert lifecycle logged (detection → notification → acknowledgment → resolution)

### 4. Admin Configures Department
1. Admin creates department (e.g., Cardiology)
2. Sets vitals thresholds specific to cardiac patients
3. Uploads cardiology-specific clinical guidelines (PDF)
4. System ingests → chunks → embeds → available for RAG
5. Assigns doctors and nurses to department
6. Configures alert routing rules
7. Tests with sample data → goes live

### 5. Emergency Alert Cascade
1. Vitals monitor detects critical: heart rate spikes to 180 bpm + SpO2 drops to 85%
2. System classifies as emergency → bypasses warning level
3. Simultaneous alerts: nurse (SMS + in-app), doctor (SMS + email), emergency team (broadcast)
4. Dashboard shows red alert banner with patient details
5. First responder acknowledges → others notified of response
6. Post-event: AI generates incident summary with timeline
7. Complete audit trail for compliance review

## Milestones

| Phase | What | Target |
|-------|------|--------|
| v0.1 | Symptom analysis + medical RAG + report upload | Week 2 |
| v0.2 | Vitals monitoring + alert system + nurse dashboard | Week 4 |
| v0.3 | Patient management + doctor portal + report intelligence | Week 6 |
| v0.4 | Analytics dashboard + admin panel + notification system | Week 8 |
| v0.5 | Multi-tenant + compliance hardening + audit logs | Week 10 |
| v1.0 | Production launch + first hospital pilot | Week 12 |

## Pricing

| Package | Price | Includes |
|---------|-------|----------|
| Clinic | $2K/mo | Symptom analysis, report intelligence, up to 500 patients, 5 staff |
| Hospital | $8K/mo | + Vitals monitoring, alerts, multi-department, 5K patients, 50 staff |
| Enterprise | $15K+ setup + $5K/mo | + EHR integration, custom protocols, unlimited patients/staff, SLA |

## Sprint-Wise Delivery Plan

| Sprint | Duration | Focus | Deliverables |
|--------|----------|-------|-------------|
| **1** | Week 1-2 | Design + DB + Auth | DB schema, Supabase auth, RBAC, project scaffold, wireframes |
| **2** | Week 3-4 | Symptom Analysis + RAG | Medical NLP, RAG pipeline, knowledge base ingestion, symptom checker API |
| **3** | Week 5-6 | Vitals + Alerts | Time-series storage, anomaly detection, alert routing, nurse dashboard |
| **4** | Week 7-8 | Reports + Patient Mgmt | Report parsing, AI interpretation, patient profiles, doctor portal |
| **5** | Week 9-10 | Analytics + Admin | Dashboard metrics, admin panel, notification system, compliance audit |
| **6** | Week 11-12 | Testing + Deploy | E2E tests, security hardening, Docker, production deploy |

## Post-Deploy — Handover → Hypercare → Support Contract

| Phase | Duration | What Happens |
|-------|----------|-------------|
| **Handover** | Week 13-14 | Documentation, staff training, runbooks, knowledge transfer |
| **Hypercare** | 30-90 days | Bug hotfixes, AI accuracy monitoring, alert threshold tuning, compliance review |
| **Support Contract** | Monthly | Bug fixes, KB refresh, model updates, prompt tuning, uptime SLA |

**Medical AI-specific hypercare:**
- [ ] Monitor symptom classification accuracy (target: 90%)
- [ ] Track vitals anomaly detection sensitivity (target: 95%)
- [ ] Monitor false positive rate for alerts (target: <10%)
- [ ] Review AI disclaimers and safety guardrails
- [ ] Validate PHI encryption and audit trail completeness
- [ ] Cost per patient interaction tracking (target: <$0.10)
- [ ] Doctor override rate analysis (how often doctors change AI recommendations)

**Support contract = recurring revenue:** $15K setup becomes $5K/mo ongoing

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Backend | FastAPI + WebSockets | Async, ML-friendly, real-time vitals |
| Frontend | Next.js 14+ + TypeScript + Tailwind | SSR, components, fast UI |
| Database | Supabase (PostgreSQL + pgvector) | Free tier, RLS, vectors native |
| Cache | Redis | Vitals thresholds, rate limiting, alert queues |
| Vector DB | Supabase pgvector | RAG retrieval (medical literature) |
| LLM | Claude Haiku (classify) + GPT-4o (reason) | Cost optimization |
| AI Orchestration | LangGraph | Multi-agent, typed state, supervisor — post-MVP |
| Notifications | Twilio (SMS) + AWS SES (email) | Global coverage |
| Auth | Supabase Auth + JWT | Free, built-in RLS |
| Monitoring | Sentry + structured logging | Error tracking, AI audit |
| Deployment | Docker + AWS ECS Fargate | Dev → prod pipeline |
| Encryption | AES-256 (PHI at rest) + TLS 1.3 (transit) | Healthcare compliance |

## Third Party Services

| Service | Purpose | Cost (Startup Tier) |
|---------|---------|-------------------|
| OpenAI / Claude API | LLM for symptom analysis, report interpretation | $20-100/mo |
| Supabase | Database + Auth + Storage + pgvector | Free tier → $25/mo |
| Twilio | SMS alerts for critical notifications | Pay-per-use |
| AWS SES | Email notifications and reports | $0.10/1000 emails |
| AWS S3 | Report storage, audit log archives | $0.023/GB/mo |
| Sentry | Error tracking | Free tier |
| Redis (ElastiCache) | Cache, alert queues, rate limiting | $15-50/mo |

---

## References

- **Architecture:** docs/ARCHITECTURE.md
- **API Spec:** docs/API_SPEC.md
- **DB Schema:** docs/DB_SCHEMA.md
- **Deployment:** docs/DEPLOYMENT.md
- **Project Spec:** PROJECTS.md (Project 5 section)
