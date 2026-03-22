-- ============================================================
-- Migration: 00008_create_clinical_tables.sql
-- Purpose:   Clinical decision support tables.
--            Currently: drug_interaction_checks.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- ============================================================

-- ============================================================
-- drug_interaction_checks
-- ============================================================
CREATE TABLE IF NOT EXISTS drug_interaction_checks (
    id                  uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id          uuid    NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    -- JSON array of medication name strings currently on the patient's record.
    current_medications jsonb   NOT NULL DEFAULT '[]',
    -- The new medication being evaluated for interactions.
    new_medication      text    NOT NULL,
    -- Array of interaction objects: [{drugs, severity, description, recommendation}].
    interactions        jsonb   NOT NULL DEFAULT '[]',
    -- Aggregated prescribing safety verdict.
    safe_to_prescribe   boolean NOT NULL,
    checked_by          uuid    NOT NULL
        REFERENCES users (id) ON DELETE RESTRICT,
    -- Data source used for the check (e.g. OpenFDA, DrugBank, clinical_rag).
    source              text    NOT NULL,
    -- Append-only clinical evidence record; no updated_at.
    created_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE  drug_interaction_checks                   IS 'Audit log of every drug interaction check request and its AI/database result.';
COMMENT ON COLUMN drug_interaction_checks.current_medications IS 'JSONB array of medication name strings from the patient medical history at time of check.';
COMMENT ON COLUMN drug_interaction_checks.interactions      IS 'JSONB array: [{drugs: [string], severity: string, description: string, recommendation: string}].';
COMMENT ON COLUMN drug_interaction_checks.safe_to_prescribe IS 'True if no contraindicated interactions were found. Doctors MUST review before prescribing.';
COMMENT ON COLUMN drug_interaction_checks.source            IS 'Knowledge source used: OpenFDA, DrugBank, internal RAG, or combined.';

CREATE INDEX IF NOT EXISTS idx_drug_interaction_checks_patient_id
    ON drug_interaction_checks (patient_id);

CREATE INDEX IF NOT EXISTS idx_drug_interaction_checks_organization_id
    ON drug_interaction_checks (organization_id);

CREATE INDEX IF NOT EXISTS idx_drug_interaction_checks_created_at
    ON drug_interaction_checks (created_at DESC);
