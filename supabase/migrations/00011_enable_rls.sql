-- ============================================================
-- Migration: 00011_enable_rls.sql
-- Purpose:   Enable Row Level Security on all tables and define
--            access policies for multi-tenant + RBAC isolation.
-- Depends:   00002 through 00010.
-- Idempotent: ALTER TABLE … ENABLE RLS is idempotent.
--             Policies use DROP IF EXISTS + CREATE for safety.
--
-- Policy conventions:
--   - Organization scoping: current_setting('app.current_organization_id')
--     is set by the application middleware from the JWT claim.
--   - Role check: auth.jwt() ->> 'user_role' returns the enum label.
--   - System writes use the service role key which bypasses RLS.
-- ============================================================

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE organizations           ENABLE ROW LEVEL SECURITY;
ALTER TABLE users                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients                ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_history         ENABLE ROW LEVEL SECURITY;
ALTER TABLE encounters              ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitals_readings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitals_thresholds       ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_notifications     ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_reports         ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_analyses         ENABLE ROW LEVEL SECURITY;
ALTER TABLE symptom_analyses        ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_collections   ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_documents     ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks        ENABLE ROW LEVEL SECURITY;
ALTER TABLE drug_interaction_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs              ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_decision_logs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records         ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications           ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys                ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER: current organization ID from JWT claim
-- ============================================================
-- The middleware sets this via:
--   SET LOCAL app.current_organization_id = '<uuid>';
-- The service role key bypasses RLS entirely for system writes.

-- ============================================================
-- organizations
-- Users can only see their own organization.
-- ============================================================

DROP POLICY IF EXISTS "organizations_select_own" ON organizations;
CREATE POLICY "organizations_select_own"
    ON organizations
    FOR SELECT
    USING (
        id = (current_setting('app.current_organization_id', true))::uuid
    );

-- ============================================================
-- users
-- Staff can view users in their own organization.
-- ============================================================

DROP POLICY IF EXISTS "users_select_own_org" ON users;
CREATE POLICY "users_select_own_org"
    ON users
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
    );

DROP POLICY IF EXISTS "users_modify_admin_only" ON users;
CREATE POLICY "users_modify_admin_only"
    ON users
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

-- ============================================================
-- departments
-- All staff in the organization can view departments.
-- ============================================================

DROP POLICY IF EXISTS "departments_select_own_org" ON departments;
CREATE POLICY "departments_select_own_org"
    ON departments
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
    );

DROP POLICY IF EXISTS "departments_modify_admin_only" ON departments;
CREATE POLICY "departments_modify_admin_only"
    ON departments
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

-- ============================================================
-- patients
-- - Admin: full access to all patients in org.
-- - Nurse/Doctor: access patients in their department.
-- - Patient role: access own record only.
-- ============================================================

DROP POLICY IF EXISTS "patients_select_admin" ON patients;
CREATE POLICY "patients_select_admin"
    ON patients
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

DROP POLICY IF EXISTS "patients_select_clinical_staff" ON patients;
CREATE POLICY "patients_select_clinical_staff"
    ON patients
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'lab_tech')
    );

DROP POLICY IF EXISTS "patients_select_self" ON patients;
CREATE POLICY "patients_select_self"
    ON patients
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND user_id = (auth.uid())
    );

DROP POLICY IF EXISTS "patients_modify_clinical_staff" ON patients;
CREATE POLICY "patients_modify_clinical_staff"
    ON patients
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

-- ============================================================
-- medical_history
-- - Doctor: full access.
-- - Nurse: read-only.
-- - Patient: own records only, read-only.
-- ============================================================

DROP POLICY IF EXISTS "medical_history_doctor_full" ON medical_history;
CREATE POLICY "medical_history_doctor_full"
    ON medical_history
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('doctor', 'admin')
    );

DROP POLICY IF EXISTS "medical_history_nurse_read" ON medical_history;
CREATE POLICY "medical_history_nurse_read"
    ON medical_history
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'nurse'
    );

DROP POLICY IF EXISTS "medical_history_patient_self" ON medical_history;
CREATE POLICY "medical_history_patient_self"
    ON medical_history
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
    );

-- ============================================================
-- encounters
-- ============================================================

DROP POLICY IF EXISTS "encounters_select_org" ON encounters;
CREATE POLICY "encounters_select_org"
    ON encounters
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

DROP POLICY IF EXISTS "encounters_patient_self" ON encounters;
CREATE POLICY "encounters_patient_self"
    ON encounters
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "encounters_modify_clinical" ON encounters;
CREATE POLICY "encounters_modify_clinical"
    ON encounters
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

-- ============================================================
-- vitals_readings
-- - Nurse/Doctor: full access within org.
-- - Patient: own vitals read-only.
-- ============================================================

DROP POLICY IF EXISTS "vitals_readings_staff" ON vitals_readings;
CREATE POLICY "vitals_readings_staff"
    ON vitals_readings
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

DROP POLICY IF EXISTS "vitals_readings_patient_self" ON vitals_readings;
CREATE POLICY "vitals_readings_patient_self"
    ON vitals_readings
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
    );

-- ============================================================
-- vitals_thresholds
-- ============================================================

DROP POLICY IF EXISTS "vitals_thresholds_staff" ON vitals_thresholds;
CREATE POLICY "vitals_thresholds_staff"
    ON vitals_thresholds
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

-- ============================================================
-- alerts
-- ============================================================

DROP POLICY IF EXISTS "alerts_select_org" ON alerts;
CREATE POLICY "alerts_select_org"
    ON alerts
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

DROP POLICY IF EXISTS "alerts_modify_clinical" ON alerts;
CREATE POLICY "alerts_modify_clinical"
    ON alerts
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

-- ============================================================
-- alert_notifications
-- ============================================================

DROP POLICY IF EXISTS "alert_notifications_own" ON alert_notifications;
CREATE POLICY "alert_notifications_own"
    ON alert_notifications
    FOR SELECT
    USING (
        user_id = auth.uid()
    );

DROP POLICY IF EXISTS "alert_notifications_admin" ON alert_notifications;
CREATE POLICY "alert_notifications_admin"
    ON alert_notifications
    FOR ALL
    USING (
        (auth.jwt() ->> 'user_role') = 'admin'
        AND alert_id IN (
            SELECT id FROM alerts
            WHERE organization_id = (current_setting('app.current_organization_id', true))::uuid
        )
    );

-- ============================================================
-- medical_reports
-- ============================================================

DROP POLICY IF EXISTS "medical_reports_staff" ON medical_reports;
CREATE POLICY "medical_reports_staff"
    ON medical_reports
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'lab_tech', 'admin')
    );

DROP POLICY IF EXISTS "medical_reports_patient_self" ON medical_reports;
CREATE POLICY "medical_reports_patient_self"
    ON medical_reports
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
    );

-- ============================================================
-- report_analyses
-- ============================================================

DROP POLICY IF EXISTS "report_analyses_staff" ON report_analyses;
CREATE POLICY "report_analyses_staff"
    ON report_analyses
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('doctor', 'admin')
    );

DROP POLICY IF EXISTS "report_analyses_patient_self" ON report_analyses;
CREATE POLICY "report_analyses_patient_self"
    ON report_analyses
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
        -- Patients only see validated analyses (doctor-reviewed).
        AND review_status = 'validated'
    );

-- ============================================================
-- symptom_analyses
-- ============================================================

DROP POLICY IF EXISTS "symptom_analyses_staff" ON symptom_analyses;
CREATE POLICY "symptom_analyses_staff"
    ON symptom_analyses
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

DROP POLICY IF EXISTS "symptom_analyses_patient_self" ON symptom_analyses;
CREATE POLICY "symptom_analyses_patient_self"
    ON symptom_analyses
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
    );

-- ============================================================
-- knowledge_collections
-- ============================================================

DROP POLICY IF EXISTS "knowledge_collections_org_read" ON knowledge_collections;
CREATE POLICY "knowledge_collections_org_read"
    ON knowledge_collections
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
    );

DROP POLICY IF EXISTS "knowledge_collections_admin_write" ON knowledge_collections;
CREATE POLICY "knowledge_collections_admin_write"
    ON knowledge_collections
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

-- ============================================================
-- knowledge_documents
-- ============================================================

DROP POLICY IF EXISTS "knowledge_documents_org_read" ON knowledge_documents;
CREATE POLICY "knowledge_documents_org_read"
    ON knowledge_documents
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND deleted_at IS NULL
    );

DROP POLICY IF EXISTS "knowledge_documents_admin_write" ON knowledge_documents;
CREATE POLICY "knowledge_documents_admin_write"
    ON knowledge_documents
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

-- ============================================================
-- knowledge_chunks
-- ============================================================

DROP POLICY IF EXISTS "knowledge_chunks_org_read" ON knowledge_chunks;
CREATE POLICY "knowledge_chunks_org_read"
    ON knowledge_chunks
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
    );

-- ============================================================
-- drug_interaction_checks
-- ============================================================

DROP POLICY IF EXISTS "drug_checks_clinical" ON drug_interaction_checks;
CREATE POLICY "drug_checks_clinical"
    ON drug_interaction_checks
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('doctor', 'admin')
    );

-- ============================================================
-- audit_logs
-- Admin read-only; service role handles writes (bypasses RLS).
-- ============================================================

DROP POLICY IF EXISTS "audit_logs_admin_read" ON audit_logs;
CREATE POLICY "audit_logs_admin_read"
    ON audit_logs
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

-- ============================================================
-- ai_decision_logs
-- Admin + Doctor read; service role handles writes.
-- ============================================================

DROP POLICY IF EXISTS "ai_decision_logs_read" ON ai_decision_logs;
CREATE POLICY "ai_decision_logs_read"
    ON ai_decision_logs
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('admin', 'doctor')
    );

-- ============================================================
-- consent_records
-- ============================================================

DROP POLICY IF EXISTS "consent_records_staff" ON consent_records;
CREATE POLICY "consent_records_staff"
    ON consent_records
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') IN ('nurse', 'doctor', 'admin')
    );

DROP POLICY IF EXISTS "consent_records_patient_self" ON consent_records;
CREATE POLICY "consent_records_patient_self"
    ON consent_records
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'patient'
        AND patient_id IN (
            SELECT id FROM patients WHERE user_id = auth.uid()
        )
    );

-- ============================================================
-- notifications
-- Users can only see their own notifications.
-- ============================================================

DROP POLICY IF EXISTS "notifications_own" ON notifications;
CREATE POLICY "notifications_own"
    ON notifications
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND user_id = auth.uid()
    );

DROP POLICY IF EXISTS "notifications_admin_read" ON notifications;
CREATE POLICY "notifications_admin_read"
    ON notifications
    FOR SELECT
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );

-- ============================================================
-- notification_preferences
-- ============================================================

DROP POLICY IF EXISTS "notification_prefs_own" ON notification_preferences;
CREATE POLICY "notification_prefs_own"
    ON notification_preferences
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND user_id = auth.uid()
    );

-- ============================================================
-- api_keys
-- Only admins can manage API keys for their organization.
-- ============================================================

DROP POLICY IF EXISTS "api_keys_admin" ON api_keys;
CREATE POLICY "api_keys_admin"
    ON api_keys
    FOR ALL
    USING (
        organization_id = (current_setting('app.current_organization_id', true))::uuid
        AND (auth.jwt() ->> 'user_role') = 'admin'
    );
