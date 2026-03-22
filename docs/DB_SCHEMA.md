# Database Schema: MediCore — AI Medical Assistant & Patient Monitoring System

## Overview

The application uses **Supabase (PostgreSQL + pgvector)** as the primary data store. This document describes the logical schema for MediCore. All schema changes must be applied via migrations. Data access is scoped by RBAC and RLS.

---

## Conventions

- **Primary keys:** UUID `id` for all main entities.
- **Timestamps:** `created_at`, `updated_at` (timestamptz) on all core tables.
- **Soft delete:** `deleted_at` (timestamptz, nullable) where required.
- **Tenancy:** `organization_id` for multi-tenant isolation; enforced via RLS.
- **PHI fields:** Encrypted at application level (AES-256) before storage; marked in column comments.
- **Indexes:** Foreign keys, common filters (status, type, organization_id, created_at), full-text on content.

---

## Core Entities

### organizations (tenants)

- **Purpose:** Multi-tenant isolation; one row per hospital/clinic.
- **Key columns:** `id` (uuid PK), `name` (text), `slug` (text unique), `type` (org_type_enum: hospital, clinic, telemedicine), `settings` (jsonb — AI config, alert defaults, working hours), `subscription_tier` (subscription_tier_enum), `created_at`, `updated_at`.
- **Indexes:** `slug`.

### users

- **Purpose:** Identity for all staff and patients.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `email` (text), `display_name` (text), `role` (user_role_enum), `department_id` (uuid FK nullable), `phone` (text nullable, encrypted), `is_active` (boolean), `metadata` (jsonb), `last_login_at` (timestamptz), `created_at`, `updated_at`.
- **Indexes:** `organization_id`, `email` (unique per org), `role`, `department_id`.

### departments

- **Purpose:** Hospital departments/wards with department-specific configuration.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `name` (text), `type` (department_type_enum), `vitals_thresholds` (jsonb — custom thresholds per department), `alert_routing` (jsonb — who gets alerts), `head_doctor_id` (uuid FK nullable), `created_at`, `updated_at`.
- **Indexes:** `organization_id`.

### patients

- **Purpose:** Patient records with medical history. PHI fields encrypted.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `user_id` (uuid FK nullable — if patient has login), `external_id` (text nullable — EHR/EMR ID), `first_name` (text, encrypted), `last_name` (text, encrypted), `date_of_birth` (date, encrypted), `gender` (gender_enum), `blood_type` (text nullable), `phone` (text, encrypted), `email` (text, encrypted), `emergency_contact` (jsonb, encrypted), `department_id` (uuid FK nullable), `ward` (text nullable), `bed` (text nullable), `status` (patient_status_enum), `metadata` (jsonb), `created_at`, `updated_at`.
- **Indexes:** `organization_id`, `user_id`, `external_id`, `department_id`, `status`, `created_at`.

### medical_history

- **Purpose:** Patient medical history entries (conditions, surgeries, allergies, medications).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `type` (medical_history_type_enum: condition, allergy, medication, surgery, family_history), `name` (text), `details` (jsonb — dosage, frequency, severity, dates), `status` (text — active, resolved, discontinued), `start_date` (date nullable), `end_date` (date nullable), `recorded_by` (uuid FK), `created_at`, `updated_at`.
- **Indexes:** `patient_id`, `organization_id`, `type`, `status`.

### encounters

- **Purpose:** Patient visits/encounters (outpatient, inpatient, emergency).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `doctor_id` (uuid FK nullable), `nurse_id` (uuid FK nullable), `encounter_type` (encounter_type_enum), `department_id` (uuid FK nullable), `status` (encounter_status_enum), `chief_complaint` (text), `notes` (text nullable), `diagnosis` (jsonb nullable), `treatment_plan` (jsonb nullable), `started_at` (timestamptz), `ended_at` (timestamptz nullable), `created_at`, `updated_at`.
- **Indexes:** `patient_id`, `organization_id`, `doctor_id`, `status`, `started_at`.

---

## Vitals & Monitoring

### vitals_readings

- **Purpose:** Individual vital sign readings. High-volume table.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `vital_type` (vital_type_enum), `value` (float), `unit` (text), `recorded_at` (timestamptz), `recorded_by` (uuid FK nullable — nurse or device), `source` (vitals_source_enum: manual, device, api), `notes` (text nullable), `created_at`.
- **Indexes:** `patient_id` + `vital_type` + `recorded_at` (composite), `organization_id`, `recorded_at`.
- **Partitioning:** Consider range partitioning by `recorded_at` (monthly) for scale.

### vitals_thresholds

- **Purpose:** Per-patient vitals thresholds (overrides department defaults).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `vital_type` (vital_type_enum), `min_value` (float nullable), `max_value` (float nullable), `critical_min` (float nullable), `critical_max` (float nullable), `set_by` (uuid FK), `created_at`, `updated_at`.
- **Indexes:** `patient_id` + `vital_type` (unique), `organization_id`.

---

## Alerts

### alerts

- **Purpose:** System-generated and manual alerts for patient conditions.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `alert_type` (alert_type_enum: vitals_anomaly, report_critical, symptom_emergency, manual), `severity` (alert_severity_enum), `title` (text), `message` (text), `trigger_data` (jsonb — what triggered the alert: vitals snapshot, threshold breached), `status` (alert_status_enum), `acknowledged_by` (uuid FK nullable), `acknowledged_at` (timestamptz nullable), `resolved_by` (uuid FK nullable), `resolved_at` (timestamptz nullable), `resolution_notes` (text nullable), `escalated` (boolean default false), `escalated_at` (timestamptz nullable), `created_at`, `updated_at`.
- **Indexes:** `organization_id`, `patient_id`, `severity`, `status`, `created_at`.

### alert_notifications

- **Purpose:** Track notification delivery per alert (who was notified, via what channel).
- **Key columns:** `id` (uuid PK), `alert_id` (uuid FK), `user_id` (uuid FK), `channel` (notification_channel_enum: in_app, sms, email, push), `sent_at` (timestamptz), `delivered` (boolean), `read_at` (timestamptz nullable), `error` (text nullable).
- **Indexes:** `alert_id`, `user_id`.

---

## Reports & Analysis

### medical_reports

- **Purpose:** Uploaded lab reports and diagnostic results.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `report_type` (report_type_enum), `report_date` (date), `file_url` (text — S3 path), `file_name` (text), `status` (report_status_enum: uploaded, processing, analyzed, reviewed, failed), `uploaded_by` (uuid FK), `notes` (text nullable), `metadata` (jsonb), `created_at`, `updated_at`.
- **Indexes:** `organization_id`, `patient_id`, `report_type`, `status`, `report_date`.

### report_analyses

- **Purpose:** AI analysis results for medical reports.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `report_id` (uuid FK), `patient_id` (uuid FK), `summary_patient` (text — plain language), `summary_doctor` (text — clinical detail), `abnormal_values` (jsonb — array of {parameter, value, unit, reference_range, severity, significance}), `trend_comparison` (jsonb nullable — comparison with previous reports), `sources` (jsonb — references used), `confidence` (float), `model_used` (text), `tokens_used` (int), `cost_usd` (float), `reviewed_by` (uuid FK nullable), `reviewed_at` (timestamptz nullable), `review_status` (review_status_enum: pending, validated, modified, rejected), `review_notes` (text nullable), `created_at`.
- **Indexes:** `report_id`, `patient_id`, `organization_id`, `review_status`.

---

## Symptom Analysis

### symptom_analyses

- **Purpose:** AI symptom analysis results.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `encounter_id` (uuid FK nullable), `symptoms_text` (text), `extracted_entities` (jsonb — symptoms, duration, severity, body location), `urgency` (urgency_enum), `urgency_confidence` (float), `possible_conditions` (jsonb — array of {condition, confidence, icd10, reasoning}), `recommended_action` (recommended_action_enum), `follow_up_questions` (jsonb — array of strings), `sources` (jsonb), `disclaimer` (text), `model_used` (text), `tokens_used` (int), `cost_usd` (float), `latency_ms` (int), `created_at`.
- **Indexes:** `patient_id`, `organization_id`, `urgency`, `created_at`.

---

## Medical Knowledge Base (RAG)

### knowledge_documents

- **Purpose:** Source documents for medical RAG (clinical guidelines, protocols, drug databases).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `collection_id` (uuid FK nullable), `title` (text), `source_type` (knowledge_source_enum: upload, url), `source_ref` (text), `specialty` (text nullable — e.g., cardiology, general), `evidence_level` (text nullable — e.g., Level I, Expert Opinion), `status` (document_status_enum: pending, processing, ready, failed), `version` (int), `metadata` (jsonb), `created_at`, `updated_at`, `deleted_at`.
- **Indexes:** `organization_id`, `status`, `specialty`.

### knowledge_chunks

- **Purpose:** Chunked text with embeddings for vector search.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `document_id` (uuid FK), `content` (text), `embedding` (vector(1536)), `chunk_index` (int), `metadata` (jsonb — page, section, title, source, publication_date, evidence_level), `created_at`.
- **Indexes:** `document_id`, `organization_id`; HNSW index on `embedding` for similarity search.

### knowledge_collections

- **Purpose:** Organize knowledge documents by specialty/category.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `name` (text), `description` (text nullable), `specialty` (text nullable), `created_at`, `updated_at`.
- **Indexes:** `organization_id`.

---

## Clinical Decision Support

### drug_interaction_checks

- **Purpose:** Log drug interaction check requests and results.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `current_medications` (jsonb — array of strings), `new_medication` (text), `interactions` (jsonb — array of {drugs, severity, description, recommendation}), `safe_to_prescribe` (boolean), `checked_by` (uuid FK), `source` (text), `created_at`.
- **Indexes:** `patient_id`, `organization_id`, `created_at`.

---

## Audit & Compliance

### audit_logs

- **Purpose:** Complete audit trail for every action (HIPAA compliance).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `actor_id` (uuid FK nullable), `actor_role` (user_role_enum), `action` (text — e.g., patient.view, report.upload, vitals.read), `resource_type` (text), `resource_id` (uuid nullable), `details` (jsonb — before/after for updates), `ip_address` (inet), `user_agent` (text nullable), `created_at`.
- **Indexes:** `organization_id`, `actor_id`, `resource_type`, `action`, `created_at`.
- **Retention:** 7 years minimum (HIPAA requirement).

### ai_decision_logs

- **Purpose:** AI-specific audit trail (model, input summary, output, confidence, cost).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK nullable), `decision_type` (text — symptom_analysis, report_interpretation, urgency_classification, drug_interaction, alert_detection), `model` (text), `input_summary` (text — NOT raw PHI, anonymized), `output_summary` (text), `confidence` (float), `input_tokens` (int), `output_tokens` (int), `cost_usd` (float), `latency_ms` (int), `success` (boolean), `error` (text nullable), `created_at`.
- **Indexes:** `organization_id`, `decision_type`, `patient_id`, `created_at`.

### consent_records

- **Purpose:** Patient consent tracking (data sharing, AI interaction, research).
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `patient_id` (uuid FK), `consent_type` (consent_type_enum: data_sharing, ai_interaction, research, voice_recording), `granted` (boolean), `granted_at` (timestamptz nullable), `revoked_at` (timestamptz nullable), `recorded_by` (uuid FK), `ip_address` (inet nullable), `created_at`, `updated_at`.
- **Indexes:** `patient_id`, `organization_id`, `consent_type`.

---

## Supporting Tables

### notifications

- **Purpose:** In-app notifications for all users.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `user_id` (uuid FK), `type` (notification_type_enum), `title` (text), `message` (text), `link` (text nullable — deep link to relevant resource), `read` (boolean default false), `read_at` (timestamptz nullable), `created_at`.
- **Indexes:** `user_id`, `organization_id`, `read`, `created_at`.

### api_keys

- **Purpose:** API key management for external integrations.
- **Key columns:** `id` (uuid PK), `organization_id` (uuid FK), `name` (text), `key_hash` (text), `scopes` (jsonb), `expires_at` (timestamptz nullable), `created_by` (uuid FK), `created_at`, `last_used_at` (timestamptz nullable).
- **Indexes:** `organization_id`, `key_hash`.

### notification_preferences

- **Purpose:** Per-user notification channel preferences.
- **Key columns:** `id` (uuid PK), `user_id` (uuid FK), `organization_id` (uuid FK), `alert_sms` (boolean default true), `alert_email` (boolean default true), `alert_push` (boolean default true), `quiet_hours_start` (time nullable), `quiet_hours_end` (time nullable), `created_at`, `updated_at`.
- **Indexes:** `user_id`.

---

## Enums (PostgreSQL)

```sql
CREATE TYPE user_role_enum AS ENUM ('patient', 'nurse', 'doctor', 'lab_tech', 'admin');
CREATE TYPE patient_status_enum AS ENUM ('active', 'discharged', 'transferred', 'deceased');
CREATE TYPE gender_enum AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
CREATE TYPE vital_type_enum AS ENUM ('heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'spo2', 'temperature', 'respiratory_rate', 'weight', 'blood_glucose');
CREATE TYPE vitals_source_enum AS ENUM ('manual', 'device', 'api');
CREATE TYPE alert_severity_enum AS ENUM ('info', 'warning', 'critical', 'emergency');
CREATE TYPE alert_status_enum AS ENUM ('active', 'acknowledged', 'resolved', 'expired', 'false_positive');
CREATE TYPE alert_type_enum AS ENUM ('vitals_anomaly', 'report_critical', 'symptom_emergency', 'manual');
CREATE TYPE report_type_enum AS ENUM ('blood_work', 'imaging', 'pathology', 'urinalysis', 'ecg', 'other');
CREATE TYPE report_status_enum AS ENUM ('uploaded', 'processing', 'analyzed', 'reviewed', 'failed');
CREATE TYPE review_status_enum AS ENUM ('pending', 'validated', 'modified', 'rejected');
CREATE TYPE urgency_enum AS ENUM ('emergency', 'urgent', 'routine', 'self_care');
CREATE TYPE recommended_action_enum AS ENUM ('emergency_visit', 'schedule_appointment', 'self_care', 'monitor', 'call_doctor');
CREATE TYPE document_status_enum AS ENUM ('pending', 'processing', 'ready', 'failed');
CREATE TYPE knowledge_source_enum AS ENUM ('upload', 'url');
CREATE TYPE notification_channel_enum AS ENUM ('in_app', 'sms', 'email', 'push');
CREATE TYPE notification_type_enum AS ENUM ('alert', 'report_ready', 'appointment_reminder', 'shift_handoff', 'system');
CREATE TYPE consent_type_enum AS ENUM ('data_sharing', 'ai_interaction', 'research', 'voice_recording');
CREATE TYPE medical_history_type_enum AS ENUM ('condition', 'allergy', 'medication', 'surgery', 'family_history');
CREATE TYPE encounter_type_enum AS ENUM ('outpatient', 'inpatient', 'emergency', 'telemedicine');
CREATE TYPE encounter_status_enum AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled');
CREATE TYPE org_type_enum AS ENUM ('hospital', 'clinic', 'telemedicine');
CREATE TYPE subscription_tier_enum AS ENUM ('clinic', 'hospital', 'enterprise');
CREATE TYPE department_type_enum AS ENUM ('general', 'cardiology', 'neurology', 'orthopedics', 'pediatrics', 'icu', 'emergency', 'laboratory', 'radiology', 'other');
```

---

## Row Level Security (RLS)

- Enable RLS on all tenant-scoped tables.
- Policy: `organization_id = current_setting('app.current_organization_id')::uuid` (set from JWT).
- `patients`: Additional RBAC — patients can only see own data; nurses/doctors see department patients; admin sees all.
- `vitals_readings`: Nurse/doctor access within department; patient self-access.
- `audit_logs`: Admin-only read; system write.
- `ai_decision_logs`: Admin + doctor read; system write.
- `medical_history`: Doctor full access; nurse read-only; patient self-access.

---

## Relationships

```
organizations (1) --> (*) users
organizations (1) --> (*) departments
organizations (1) --> (*) patients
departments   (1) --> (*) patients (ward assignment)
departments   (1) --> (*) users (staff assignment)
patients      (1) --> (*) medical_history
patients      (1) --> (*) encounters
patients      (1) --> (*) vitals_readings
patients      (1) --> (*) vitals_thresholds
patients      (1) --> (*) alerts
patients      (1) --> (*) medical_reports
patients      (1) --> (*) symptom_analyses
patients      (1) --> (*) consent_records
medical_reports (1) --> (1) report_analyses
alerts        (1) --> (*) alert_notifications
knowledge_collections (1) --> (*) knowledge_documents
knowledge_documents (1) --> (*) knowledge_chunks
users         (1) --> (*) notifications
```

---

## References

- **PRD:** docs/PRD.md
- **Architecture:** docs/ARCHITECTURE.md
- **API:** docs/API_SPEC.md
- **Deployment:** docs/DEPLOYMENT.md
