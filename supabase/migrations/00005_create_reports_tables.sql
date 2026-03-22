-- ============================================================
-- Migration: 00005_create_reports_tables.sql
-- Purpose:   Medical reports (uploaded files) and their AI
--            analysis results.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- ============================================================

-- ============================================================
-- medical_reports
-- ============================================================
CREATE TABLE IF NOT EXISTS medical_reports (
    id              uuid                PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id      uuid                NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    report_type     report_type_enum    NOT NULL,
    report_date     date                NOT NULL,
    -- S3 object path; full URL constructed by the application.
    file_url        text                NOT NULL,
    file_name       text                NOT NULL,
    status          report_status_enum  NOT NULL DEFAULT 'uploaded',
    uploaded_by     uuid                NOT NULL
        REFERENCES users (id) ON DELETE RESTRICT,
    notes           text,
    -- File size, MIME type, page count, lab source, etc.
    metadata        jsonb               NOT NULL DEFAULT '{}',
    created_at      timestamptz         NOT NULL DEFAULT now(),
    updated_at      timestamptz         NOT NULL DEFAULT now()
);

COMMENT ON TABLE  medical_reports          IS 'Uploaded lab reports and diagnostic results awaiting or having undergone AI analysis.';
COMMENT ON COLUMN medical_reports.file_url IS 'S3 object key (path). Presigned URL is generated on the fly — never stored here.';
COMMENT ON COLUMN medical_reports.metadata IS 'JSONB: file_size_bytes, mime_type, page_count, lab_name, accession_number, etc.';

CREATE INDEX IF NOT EXISTS idx_medical_reports_organization_id
    ON medical_reports (organization_id);

CREATE INDEX IF NOT EXISTS idx_medical_reports_patient_id
    ON medical_reports (patient_id);

CREATE INDEX IF NOT EXISTS idx_medical_reports_report_type
    ON medical_reports (report_type);

CREATE INDEX IF NOT EXISTS idx_medical_reports_status
    ON medical_reports (status);

CREATE INDEX IF NOT EXISTS idx_medical_reports_report_date
    ON medical_reports (report_date DESC);

-- ============================================================
-- report_analyses
-- ============================================================
CREATE TABLE IF NOT EXISTS report_analyses (
    id                  uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    report_id           uuid                    NOT NULL
        REFERENCES medical_reports (id) ON DELETE CASCADE,
    patient_id          uuid                    NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    -- Patient-facing plain language summary (no clinical jargon).
    summary_patient     text                    NOT NULL,
    -- Doctor-facing clinical detail with references.
    summary_doctor      text                    NOT NULL,
    -- Array of {parameter, value, unit, reference_range, severity, significance}.
    abnormal_values     jsonb                   NOT NULL DEFAULT '[]',
    -- Comparison with prior reports: {changes, trends, prior_report_id}.
    trend_comparison    jsonb,
    -- RAG sources used: [{title, url, evidence_level, excerpt}].
    sources             jsonb                   NOT NULL DEFAULT '[]',
    -- Model confidence score 0.0–1.0.
    confidence          double precision        NOT NULL,
    model_used          text                    NOT NULL,
    tokens_used         integer                 NOT NULL DEFAULT 0,
    cost_usd            double precision        NOT NULL DEFAULT 0.0,
    reviewed_by         uuid
        REFERENCES users (id) ON DELETE SET NULL,
    reviewed_at         timestamptz,
    review_status       review_status_enum      NOT NULL DEFAULT 'pending',
    review_notes        text,
    -- No updated_at: AI output is immutable; review creates a new record
    -- or adds reviewed_by/review_status on this row.
    created_at          timestamptz             NOT NULL DEFAULT now()
);

COMMENT ON TABLE  report_analyses                   IS 'AI-generated interpretation of medical_reports. Immutable after creation; doctor review adds reviewed_by metadata.';
COMMENT ON COLUMN report_analyses.summary_patient   IS 'Plain-language summary suitable for patients; no clinical jargon.';
COMMENT ON COLUMN report_analyses.summary_doctor    IS 'Clinical-grade summary with values, reference ranges, and recommendations.';
COMMENT ON COLUMN report_analyses.abnormal_values   IS 'JSONB array: [{parameter, value, unit, reference_range, severity, significance}].';
COMMENT ON COLUMN report_analyses.sources           IS 'RAG references: [{title, url, evidence_level, excerpt}].';
COMMENT ON COLUMN report_analyses.confidence        IS 'Model confidence score (0.0–1.0). Values below 0.6 flag for mandatory doctor review.';
COMMENT ON COLUMN report_analyses.cost_usd          IS 'OpenAI inference cost for this analysis in USD.';

CREATE INDEX IF NOT EXISTS idx_report_analyses_report_id
    ON report_analyses (report_id);

CREATE INDEX IF NOT EXISTS idx_report_analyses_patient_id
    ON report_analyses (patient_id);

CREATE INDEX IF NOT EXISTS idx_report_analyses_organization_id
    ON report_analyses (organization_id);

CREATE INDEX IF NOT EXISTS idx_report_analyses_review_status
    ON report_analyses (review_status);
