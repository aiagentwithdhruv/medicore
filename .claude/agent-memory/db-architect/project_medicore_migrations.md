---
name: MediCore Supabase Migrations
description: Status and design decisions for the 12 MediCore SQL migrations written on 2026-03-22.
type: project
---

All 12 migration files were written and are at `supabase/migrations/`.

**Why:** Phase 1 of the MediCore build order — foundation step 2 (Supabase setup + migrations).

**How to apply:** Run `supabase db push` from the project root, or apply to a linked Supabase project via the CLI. Files are numbered 00001–00012 and must be applied in order.

## Migration map

| File | Tables / Objects |
|------|-----------------|
| 00001 | 23 PostgreSQL enums (all from DB_SCHEMA.md) |
| 00002 | organizations, departments, users, patients, medical_history, encounters |
| 00003 | vitals_readings, vitals_thresholds |
| 00004 | alerts, alert_notifications |
| 00005 | medical_reports, report_analyses |
| 00006 | symptom_analyses |
| 00007 | pgvector extension, knowledge_collections, knowledge_documents, knowledge_chunks (HNSW index) |
| 00008 | drug_interaction_checks |
| 00009 | audit_logs, ai_decision_logs, consent_records |
| 00010 | notifications, notification_preferences, api_keys |
| 00011 | RLS enabled on all 23 tables; policies for org scoping + RBAC |
| 00012 | set_updated_at() trigger function + triggers on 13 tables |

## Key design decisions

- departments is created before users so the FK on users.department_id can reference it without a deferred constraint. The FK on departments.head_doctor_id back to users uses DEFERRABLE INITIALLY DEFERRED and is added after users exists.
- vitals_readings has no updated_at (append-only). Same for report_analyses, symptom_analyses, drug_interaction_checks, audit_logs, ai_decision_logs, alert_notifications, notifications, knowledge_chunks.
- HNSW index on knowledge_chunks.embedding uses vector_cosine_ops with m=16, ef_construction=64.
- RLS policy convention: `current_setting('app.current_organization_id', true)::uuid` for tenant scoping; `auth.jwt() ->> 'user_role'` for RBAC. Service role key bypasses RLS for all system writes.
- Patients have three SELECT policies: admin (all org patients), clinical staff (all), patient self (user_id = auth.uid()).
- audit_logs and ai_decision_logs are admin/doctor read-only; the application writes via the service role key which bypasses RLS.
- report_analyses: patients only see rows where review_status = 'validated'.
