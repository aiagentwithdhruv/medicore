-- ============================================================
-- Migration: 00009_create_audit_tables.sql
-- Purpose:   HIPAA-compliant audit trail: action logs, AI
--            decision logs, and patient consent records.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- Retention:  audit_logs — minimum 7 years per HIPAA requirement.
--             ai_decision_logs — minimum 7 years (AI Act + HIPAA).
-- ============================================================

-- ============================================================
-- audit_logs
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id              uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid            NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    -- Nullable: system/background jobs may not have a human actor.
    actor_id        uuid
        REFERENCES users (id) ON DELETE SET NULL,
    actor_role      user_role_enum,
    -- Namespaced action verb: patient.view, report.upload, vitals.write, etc.
    action          text            NOT NULL,
    -- Plural noun matching the affected database table / domain object.
    resource_type   text            NOT NULL,
    resource_id     uuid,
    -- Before/after state for updates; event context for reads/deletes.
    details         jsonb           NOT NULL DEFAULT '{}',
    ip_address      inet,
    user_agent      text,
    -- Append-only: audit records are never modified or deleted in production.
    created_at      timestamptz     NOT NULL DEFAULT now()
);

COMMENT ON TABLE  audit_logs              IS 'Complete action audit trail — required for HIPAA compliance. Minimum 7-year retention. NEVER delete rows.';
COMMENT ON COLUMN audit_logs.action       IS 'Namespaced action: patient.view | report.upload | vitals.write | alert.acknowledge | auth.login, etc.';
COMMENT ON COLUMN audit_logs.details      IS 'JSONB: {before, after} for updates; {reason} for deletes; {query_params} for reads.';
COMMENT ON COLUMN audit_logs.actor_id     IS 'NULL for automated system events (scheduled jobs, webhooks, ingestion workers).';
COMMENT ON COLUMN audit_logs.resource_id  IS 'UUID of the affected entity. NULL for list/search operations.';

CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id
    ON audit_logs (organization_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id
    ON audit_logs (actor_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_type
    ON audit_logs (resource_type);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action
    ON audit_logs (action);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
    ON audit_logs (created_at DESC);

-- ============================================================
-- ai_decision_logs
-- ============================================================
CREATE TABLE IF NOT EXISTS ai_decision_logs (
    id              uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    -- Nullable: some AI calls (e.g., knowledge ingestion) are not patient-scoped.
    patient_id      uuid
        REFERENCES patients (id) ON DELETE SET NULL,
    -- Type of AI decision made.
    decision_type   text    NOT NULL,
    -- OpenAI model identifier, e.g. gpt-4o, claude-3-haiku-20240307.
    model           text    NOT NULL,
    -- Anonymized/summarized input — MUST NOT contain raw PHI.
    input_summary   text    NOT NULL,
    -- Summarized AI output — MUST NOT contain raw PHI.
    output_summary  text    NOT NULL,
    -- 0.0–1.0 confidence or None when not applicable.
    confidence      double precision,
    input_tokens    integer NOT NULL DEFAULT 0,
    output_tokens   integer NOT NULL DEFAULT 0,
    cost_usd        double precision NOT NULL DEFAULT 0.0,
    -- Wall-clock end-to-end latency in milliseconds.
    latency_ms      integer NOT NULL DEFAULT 0,
    success         boolean NOT NULL DEFAULT true,
    -- Error message when success=false.
    error           text,
    -- Append-only AI evidence record.
    created_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE  ai_decision_logs                 IS 'AI-specific audit trail for every model call. Required for clinical AI governance and cost tracking.';
COMMENT ON COLUMN ai_decision_logs.decision_type   IS 'Enum-like text: symptom_analysis | report_interpretation | urgency_classification | drug_interaction | alert_detection.';
COMMENT ON COLUMN ai_decision_logs.input_summary   IS 'Anonymized summary of model input — MUST NOT contain raw PHI. Used for debugging and governance.';
COMMENT ON COLUMN ai_decision_logs.output_summary  IS 'Summarized model output — MUST NOT contain raw PHI. Full output stored in the domain table (report_analyses, etc.).';
COMMENT ON COLUMN ai_decision_logs.cost_usd        IS 'Actual OpenAI API cost for this call. Used for per-tenant billing and budget tracking.';

CREATE INDEX IF NOT EXISTS idx_ai_decision_logs_organization_id
    ON ai_decision_logs (organization_id);

CREATE INDEX IF NOT EXISTS idx_ai_decision_logs_decision_type
    ON ai_decision_logs (decision_type);

CREATE INDEX IF NOT EXISTS idx_ai_decision_logs_patient_id
    ON ai_decision_logs (patient_id);

CREATE INDEX IF NOT EXISTS idx_ai_decision_logs_created_at
    ON ai_decision_logs (created_at DESC);

-- ============================================================
-- consent_records
-- ============================================================
CREATE TABLE IF NOT EXISTS consent_records (
    id              uuid                PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id      uuid                NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    consent_type    consent_type_enum   NOT NULL,
    -- True when consent is active; false when never granted or revoked.
    granted         boolean             NOT NULL DEFAULT false,
    granted_at      timestamptz,
    revoked_at      timestamptz,
    -- Staff or system that recorded the consent action.
    recorded_by     uuid                NOT NULL
        REFERENCES users (id) ON DELETE RESTRICT,
    -- Patient IP at time of digital consent signature.
    ip_address      inet,
    created_at      timestamptz         NOT NULL DEFAULT now(),
    updated_at      timestamptz         NOT NULL DEFAULT now()
);

COMMENT ON TABLE  consent_records               IS 'Patient consent records for data sharing, AI use, research participation, and voice recording.';
COMMENT ON COLUMN consent_records.granted       IS 'Current consent state. Check revoked_at to distinguish never-granted from revoked.';
COMMENT ON COLUMN consent_records.ip_address    IS 'PHI-adjacent — patient IP at time of digital signature. Used for legal evidence of consent.';

CREATE INDEX IF NOT EXISTS idx_consent_records_patient_id
    ON consent_records (patient_id);

CREATE INDEX IF NOT EXISTS idx_consent_records_organization_id
    ON consent_records (organization_id);

CREATE INDEX IF NOT EXISTS idx_consent_records_consent_type
    ON consent_records (consent_type);
