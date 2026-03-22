-- ============================================================
-- Migration: 00006_create_symptoms_table.sql
-- Purpose:   AI symptom analysis results.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- ============================================================

-- ============================================================
-- symptom_analyses
-- ============================================================
CREATE TABLE IF NOT EXISTS symptom_analyses (
    id                  uuid                        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid                        NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id          uuid                        NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    -- Nullable: symptom analysis can occur outside a formal encounter.
    encounter_id        uuid
        REFERENCES encounters (id) ON DELETE SET NULL,
    -- Raw free-text input from the patient.
    symptoms_text       text                        NOT NULL,
    -- NLP extraction: [{symptom, duration, severity, body_location, onset}].
    extracted_entities  jsonb                       NOT NULL DEFAULT '{}',
    urgency             urgency_enum                NOT NULL,
    -- 0.0–1.0 model confidence in the urgency classification.
    urgency_confidence  double precision            NOT NULL,
    -- [{condition, confidence, icd10, reasoning}] ordered by confidence desc.
    possible_conditions jsonb                       NOT NULL DEFAULT '[]',
    recommended_action  recommended_action_enum     NOT NULL,
    -- Clarifying questions to narrow diagnosis.
    follow_up_questions jsonb                       NOT NULL DEFAULT '[]',
    -- RAG sources: [{title, url, evidence_level, excerpt}].
    sources             jsonb                       NOT NULL DEFAULT '[]',
    -- Mandatory patient-facing medical disclaimer text.
    disclaimer          text                        NOT NULL,
    model_used          text                        NOT NULL,
    tokens_used         integer                     NOT NULL DEFAULT 0,
    cost_usd            double precision            NOT NULL DEFAULT 0.0,
    -- End-to-end AI pipeline latency.
    latency_ms          integer                     NOT NULL DEFAULT 0,
    -- Append-only; no updated_at.
    created_at          timestamptz                 NOT NULL DEFAULT now()
);

COMMENT ON TABLE  symptom_analyses                      IS 'AI-generated symptom analysis results. Append-only — one row per analysis session.';
COMMENT ON COLUMN symptom_analyses.symptoms_text        IS 'Raw patient-submitted symptom text. Stored for audit; not re-exposed to AI without sanitization.';
COMMENT ON COLUMN symptom_analyses.extracted_entities   IS 'NLP-extracted symptom entities: [{symptom, duration, severity, body_location, onset}].';
COMMENT ON COLUMN symptom_analyses.possible_conditions  IS 'JSONB array of [{condition, confidence, icd10, reasoning}] ordered by confidence desc.';
COMMENT ON COLUMN symptom_analyses.disclaimer           IS 'Mandatory medical disclaimer: AI does not diagnose; see a doctor. Must always be present.';
COMMENT ON COLUMN symptom_analyses.urgency_confidence   IS 'Haiku model confidence in urgency classification (0.0–1.0).';
COMMENT ON COLUMN symptom_analyses.latency_ms           IS 'Total wall-clock AI pipeline latency in milliseconds. Used for performance monitoring.';

CREATE INDEX IF NOT EXISTS idx_symptom_analyses_patient_id
    ON symptom_analyses (patient_id);

CREATE INDEX IF NOT EXISTS idx_symptom_analyses_organization_id
    ON symptom_analyses (organization_id);

CREATE INDEX IF NOT EXISTS idx_symptom_analyses_urgency
    ON symptom_analyses (urgency);

CREATE INDEX IF NOT EXISTS idx_symptom_analyses_created_at
    ON symptom_analyses (created_at DESC);
