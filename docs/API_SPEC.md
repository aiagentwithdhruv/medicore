# API Specification: MediCore — AI Medical Assistant & Patient Monitoring System

## Overview

This document defines the API surface for MediCore. The backend is FastAPI (Python). **API consumers:** (1) Doctor Portal (web); (2) Nurse Dashboard (web); (3) Patient Portal (web); (4) Admin Panel (web); (5) Lab Interface (web). All use the same versioned APIs; role-specific endpoints are protected by RBAC.

---

## Base and Conventions

- **Base URL:** `https://<api-host>/api/v1` (or per environment).
- **Versioning:** URL path `/api/v1`; new breaking changes under `/api/v2`.
- **Auth:** JWT via Supabase Auth (`Authorization: Bearer <token>`). API keys for external integrations (`X-API-Key`).
- **Responses:** JSON; consistent envelope: `{"data": ..., "error": null, "message": "ok"}` for success; `{"data": null, "error": {"code": "...", "message": "...", "details": ...}}` for errors.
- **Status codes:** 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Too Many Requests, 500 Internal Server Error.
- **Rate limiting:** Applied per role; 429 with `Retry-After` when exceeded. Stricter limits on AI endpoints.
- **Idempotency:** Support `Idempotency-Key` header for POST operations (patient creation, alert acknowledgment).
- **PHI Headers:** Responses containing PHI include `X-PHI-Contains: true` for client-side handling.

---

## 1. Authentication & Users

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/auth/login` | Login with email/password; returns JWT | Public |
| POST | `/auth/signup` | Register new user (patient self-signup or admin invite) | Public / Admin |
| POST | `/auth/refresh` | Refresh JWT token | Authenticated |
| POST | `/auth/logout` | Invalidate session | Authenticated |
| GET | `/auth/me` | Get current user profile and role | Authenticated |
| PATCH | `/auth/me` | Update profile (display name, preferences) | Authenticated |

---

## 2. Patient Management

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/patients` | List patients (filters: department, status; pagination) | Nurse, Doctor, Admin |
| GET | `/patients/{id}` | Get patient profile (demographics, medical history) | Nurse, Doctor, Admin, Self |
| POST | `/patients` | Register new patient | Nurse, Doctor, Admin |
| PATCH | `/patients/{id}` | Update patient info (allergies, medications, conditions) | Nurse, Doctor, Admin |
| GET | `/patients/{id}/history` | Full medical history (conditions, surgeries, allergies, medications) | Doctor, Admin |
| GET | `/patients/{id}/encounters` | List encounters/visits (paginated) | Nurse, Doctor, Admin, Self |
| POST | `/patients/{id}/encounters` | Create new encounter/visit record | Nurse, Doctor |
| GET | `/patients/{id}/timeline` | Unified timeline (vitals, reports, encounters, alerts) | Doctor, Admin |
| POST | `/patients/{id}/consent` | Record patient consent (data sharing, AI interaction) | Patient, Admin |
| GET | `/patients/{id}/consent` | Get consent status | Nurse, Doctor, Admin, Self |

---

## 3. Symptom Analysis (AI)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/symptoms/analyze` | Submit symptoms for AI analysis | Patient, Nurse, Doctor |
| GET | `/symptoms/history/{patient_id}` | Get symptom analysis history for patient | Doctor, Nurse, Self |
| GET | `/symptoms/{analysis_id}` | Get specific analysis result with full AI chain | Doctor, Nurse, Self |

### POST `/symptoms/analyze` — Request Body

```json
{
  "patient_id": "uuid",
  "symptoms_text": "I've had a headache for 3 days with nausea and light sensitivity",
  "duration": "3 days",
  "severity": "moderate",
  "additional_context": "No fever, taking ibuprofen"
}
```

### Response

```json
{
  "data": {
    "analysis_id": "uuid",
    "urgency": "routine",
    "urgency_confidence": 0.87,
    "possible_conditions": [
      {
        "condition": "Migraine",
        "confidence": 0.72,
        "icd10": "G43.909",
        "reasoning": "Headache with nausea and photosensitivity pattern"
      },
      {
        "condition": "Tension headache",
        "confidence": 0.18,
        "icd10": "G44.209",
        "reasoning": "Duration and location consistent"
      }
    ],
    "recommended_action": "schedule_appointment",
    "follow_up_questions": [
      "Is the headache on one side or both sides?",
      "Do you see flashing lights or spots before the headache?"
    ],
    "sources": [
      {"title": "IHS Classification ICHD-3", "type": "clinical_guideline"}
    ],
    "disclaimer": "This is an AI-generated assessment and does not constitute a medical diagnosis. Please consult a healthcare professional.",
    "ai_metadata": {
      "model": "gpt-4o",
      "tokens_used": 850,
      "cost_usd": 0.034,
      "latency_ms": 2100
    }
  }
}
```

---

## 4. Vitals Monitoring

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/vitals/ingest` | Submit vitals readings (batch) | Nurse, Device API |
| GET | `/vitals/{patient_id}` | Get vitals history (filters: type, time range; pagination) | Nurse, Doctor, Self |
| GET | `/vitals/{patient_id}/latest` | Get latest vitals snapshot | Nurse, Doctor, Self |
| GET | `/vitals/{patient_id}/trends` | Get vitals trend analysis (rolling averages, direction) | Doctor, Nurse |
| WebSocket | `/ws/vitals/{patient_id}` | Live vitals stream for a patient | Nurse, Doctor |
| WebSocket | `/ws/vitals/dashboard` | Multi-patient vitals stream (nurse dashboard) | Nurse |

### POST `/vitals/ingest` — Request Body

```json
{
  "patient_id": "uuid",
  "readings": [
    {
      "type": "heart_rate",
      "value": 78.0,
      "unit": "bpm",
      "recorded_at": "2026-03-22T14:30:00Z"
    },
    {
      "type": "blood_pressure_systolic",
      "value": 120.0,
      "unit": "mmHg",
      "recorded_at": "2026-03-22T14:30:00Z"
    },
    {
      "type": "blood_pressure_diastolic",
      "value": 80.0,
      "unit": "mmHg",
      "recorded_at": "2026-03-22T14:30:00Z"
    },
    {
      "type": "spo2",
      "value": 97.0,
      "unit": "%",
      "recorded_at": "2026-03-22T14:30:00Z"
    },
    {
      "type": "temperature",
      "value": 36.8,
      "unit": "celsius",
      "recorded_at": "2026-03-22T14:30:00Z"
    }
  ],
  "recorded_by": "uuid",
  "notes": "Patient resting, post-meal"
}
```

### WebSocket `/ws/vitals/dashboard` — Events

```json
// Server -> Client: vitals update
{
  "event": "vitals_update",
  "patient_id": "uuid",
  "patient_name": "John Doe",
  "ward": "ICU-2",
  "bed": "B4",
  "readings": { "heart_rate": 78, "spo2": 97, "bp": "120/80", "temp": 36.8 },
  "status": "normal",
  "timestamp": "2026-03-22T14:30:00Z"
}

// Server -> Client: alert triggered
{
  "event": "alert_triggered",
  "alert_id": "uuid",
  "patient_id": "uuid",
  "severity": "critical",
  "message": "SpO2 dropped to 88% — immediate attention required",
  "vitals_snapshot": { "spo2": 88, "heart_rate": 110 },
  "timestamp": "2026-03-22T14:35:00Z"
}
```

---

## 5. Alert System

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/alerts` | List alerts (filters: severity, status, patient, department; pagination) | Nurse, Doctor, Admin |
| GET | `/alerts/{id}` | Get alert details with full lifecycle | Nurse, Doctor, Admin |
| POST | `/alerts/{id}/acknowledge` | Acknowledge an alert | Nurse, Doctor |
| POST | `/alerts/{id}/resolve` | Resolve an alert with notes | Nurse, Doctor |
| POST | `/alerts/{id}/escalate` | Manually escalate an alert | Nurse |
| GET | `/alerts/active` | List active (unresolved) alerts | Nurse, Doctor |
| GET | `/alerts/stats` | Alert statistics (response time, frequency, false positive rate) | Admin, Doctor |

### Alert Severity Levels

| Level | Notification | Auto-Escalate |
|-------|-------------|---------------|
| `info` | In-app only | Never |
| `warning` | In-app + nurse dashboard highlight | After 15 min |
| `critical` | SMS (nurse) + email (doctor) + in-app | After 5 min |
| `emergency` | SMS (nurse + doctor + emergency team) + in-app broadcast | After 2 min |

---

## 6. Medical Reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/reports/upload` | Upload lab report (PDF/image, multipart) | Lab Tech, Nurse, Doctor |
| GET | `/reports/{patient_id}` | List reports for patient (paginated) | Doctor, Nurse, Self |
| GET | `/reports/{id}/detail` | Get report with AI analysis | Doctor, Nurse, Self |
| POST | `/reports/{id}/analyze` | Trigger/re-trigger AI analysis | Doctor |
| PATCH | `/reports/{id}/review` | Doctor reviews/validates AI analysis | Doctor |
| GET | `/reports/{id}/comparison` | Compare with previous reports (same type) | Doctor |

### POST `/reports/upload` — Multipart Form

- `file`: PDF or image file
- `patient_id`: UUID
- `report_type`: enum (blood_work, imaging, pathology, urinalysis, other)
- `report_date`: ISO date
- `notes`: optional text

### GET `/reports/{id}/detail` — Response

```json
{
  "data": {
    "id": "uuid",
    "patient_id": "uuid",
    "report_type": "blood_work",
    "file_url": "https://s3.../report.pdf",
    "status": "analyzed",
    "ai_analysis": {
      "summary_patient": "Your blood sugar levels are slightly elevated. Your cholesterol is within normal range.",
      "summary_doctor": "Fasting glucose 126 mg/dL (elevated, pre-diabetic range). HbA1c 6.2% (borderline). LDL 98 mg/dL (optimal). CBC within normal limits.",
      "abnormal_values": [
        {
          "parameter": "Fasting Glucose",
          "value": 126,
          "unit": "mg/dL",
          "reference_range": "70-100",
          "severity": "elevated",
          "clinical_significance": "Pre-diabetic range. Recommend repeat fasting glucose and HbA1c in 3 months."
        }
      ],
      "trend_vs_previous": {
        "fasting_glucose": {"previous": 112, "current": 126, "direction": "increasing", "concern": true}
      },
      "sources": [{"title": "ADA Standards of Medical Care 2026", "type": "clinical_guideline"}],
      "confidence": 0.89
    },
    "doctor_review": {
      "reviewed_by": "uuid",
      "reviewed_at": "2026-03-22T16:00:00Z",
      "notes": "Agree with AI assessment. Scheduling follow-up.",
      "status": "validated"
    }
  }
}
```

---

## 7. Medical Knowledge Base

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/knowledge/documents` | List KB documents (with status) | Doctor, Admin |
| POST | `/knowledge/documents` | Upload document (clinical guidelines, protocols) | Admin |
| GET | `/knowledge/documents/{id}` | Document metadata and ingestion status | Admin |
| DELETE | `/knowledge/documents/{id}` | Remove document and chunks | Admin |
| POST | `/knowledge/search` | RAG search across medical KB | Doctor, Nurse |
| GET | `/knowledge/collections` | List collections (e.g., cardiology, general medicine) | Doctor, Admin |
| POST | `/knowledge/collections` | Create collection | Admin |

---

## 8. Clinical Decision Support

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/clinical/drug-interactions` | Check drug-drug interactions | Doctor, Nurse |
| POST | `/clinical/dosage-check` | Validate dosage (age/weight/condition) | Doctor, Nurse |
| POST | `/clinical/treatment-suggest` | AI treatment protocol suggestions | Doctor |
| GET | `/clinical/icd10/search` | Search ICD-10 codes by symptom/condition | Doctor |

### POST `/clinical/drug-interactions` — Request/Response

```json
// Request
{
  "patient_id": "uuid",
  "medications": ["metformin", "lisinopril", "aspirin"],
  "new_medication": "ibuprofen"
}

// Response
{
  "data": {
    "interactions": [
      {
        "drugs": ["aspirin", "ibuprofen"],
        "severity": "moderate",
        "description": "Concurrent use may increase risk of GI bleeding",
        "recommendation": "Consider acetaminophen as alternative",
        "source": "DrugBank interaction database"
      }
    ],
    "safe_to_prescribe": false,
    "disclaimer": "AI-generated drug interaction check. Verify with pharmacist."
  }
}
```

---

## 9. Notifications

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/notifications` | List notifications for current user (paginated) | Authenticated |
| PATCH | `/notifications/{id}/read` | Mark notification as read | Authenticated |
| POST | `/notifications/preferences` | Set notification preferences (channels, quiet hours) | Authenticated |
| GET | `/notifications/preferences` | Get notification preferences | Authenticated |

---

## 10. Admin & Configuration

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/admin/users` | List all users (filters: role, department, status) | Admin |
| POST | `/admin/users` | Create user (invite staff member) | Admin |
| PATCH | `/admin/users/{id}` | Update user (role, department, status) | Admin |
| DELETE | `/admin/users/{id}` | Deactivate user (soft delete) | Admin |
| GET | `/admin/departments` | List departments | Admin |
| POST | `/admin/departments` | Create department | Admin |
| PATCH | `/admin/departments/{id}` | Update department (thresholds, routing) | Admin |
| GET | `/admin/config/ai` | AI configuration (models, thresholds, disclaimers) | Admin |
| PATCH | `/admin/config/ai` | Update AI configuration | Admin |
| GET | `/admin/config/alerts` | Alert threshold configuration | Admin |
| PATCH | `/admin/config/alerts` | Update alert thresholds | Admin |
| GET | `/admin/api-keys` | List API keys (masked) | Admin |
| POST | `/admin/api-keys` | Create API key | Admin |
| DELETE | `/admin/api-keys/{id}` | Revoke API key | Admin |

---

## 11. Analytics & Monitoring

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/analytics/dashboard` | Overview: patient count, alert metrics, AI usage, resolution times | Admin, Doctor |
| GET | `/analytics/alerts` | Alert analytics (response time, frequency, false positive rate) | Admin |
| GET | `/analytics/ai-performance` | AI accuracy, confidence distribution, cost per interaction | Admin |
| GET | `/analytics/department/{id}` | Department-specific metrics | Admin, Doctor |
| GET | `/analytics/compliance` | Compliance audit summary (access logs, consent, PHI exposure) | Admin |

---

## 12. Audit & Compliance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/audit/logs` | Query audit logs (filters: actor, action, resource, time range) | Admin |
| GET | `/audit/ai-decisions` | AI decision audit trail (model, input, output, confidence, cost) | Admin, Doctor |
| GET | `/audit/phi-access` | PHI access log (who accessed what patient data, when) | Admin |

---

## 13. Health & System

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/health` | Basic health check (DB, Redis, external deps) | Public |
| GET | `/health/detailed` | Component-level status | Admin |

---

## Rate Limiting by Role

| Role | Standard Endpoints | AI Endpoints | WebSocket |
|------|-------------------|-------------|-----------|
| Patient | 60 req/min | 10 req/min | 1 connection |
| Nurse | 120 req/min | 30 req/min | 5 connections |
| Doctor | 120 req/min | 30 req/min | 5 connections |
| Lab Tech | 60 req/min | 5 req/min | N/A |
| Admin | 200 req/min | 50 req/min | 10 connections |
| API Key | 300 req/min | 100 req/min | N/A |

---

## References

- **PRD:** docs/PRD.md
- **Architecture:** docs/ARCHITECTURE.md
- **DB schema:** docs/DB_SCHEMA.md
- **Deployment:** docs/DEPLOYMENT.md
