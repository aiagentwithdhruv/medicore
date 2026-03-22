-- ============================================================
-- Migration: 00003_create_vitals_tables.sql
-- Purpose:   Vitals readings and per-patient threshold overrides.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- Notes:
--   vitals_readings is a high-volume append-only table.
--   Consider range partitioning by recorded_at (monthly) at scale.
-- ============================================================

-- ============================================================
-- vitals_readings
-- ============================================================
CREATE TABLE IF NOT EXISTS vitals_readings (
    id              uuid                PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id      uuid                NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    vital_type      vital_type_enum     NOT NULL,
    value           double precision    NOT NULL,
    unit            text                NOT NULL,
    recorded_at     timestamptz         NOT NULL DEFAULT now(),
    -- Nullable: automated device ingestion may have no human actor.
    recorded_by     uuid
        REFERENCES users (id) ON DELETE SET NULL,
    source          vitals_source_enum  NOT NULL DEFAULT 'manual',
    notes           text,
    -- No updated_at: readings are immutable once written.
    created_at      timestamptz         NOT NULL DEFAULT now()
);

COMMENT ON TABLE  vitals_readings             IS 'Individual vital sign readings. High-volume append-only table. Consider monthly range partitioning at scale.';
COMMENT ON COLUMN vitals_readings.value       IS 'Numeric reading value. Interpretation depends on vital_type and unit.';
COMMENT ON COLUMN vitals_readings.recorded_by IS 'Nurse or system/device user who recorded the value. NULL for automated API ingestion.';
COMMENT ON COLUMN vitals_readings.source      IS 'Origin of the reading: manual (nurse), device (IoT), api (external system).';

-- Composite index — the primary access pattern: a patient's readings
-- for a specific vital type ordered chronologically.
CREATE INDEX IF NOT EXISTS idx_vitals_readings_patient_type_time
    ON vitals_readings (patient_id, vital_type, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_vitals_readings_organization_id
    ON vitals_readings (organization_id);

CREATE INDEX IF NOT EXISTS idx_vitals_readings_recorded_at
    ON vitals_readings (recorded_at DESC);

-- ============================================================
-- vitals_thresholds
-- ============================================================
CREATE TABLE IF NOT EXISTS vitals_thresholds (
    id              uuid                PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id      uuid                NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    vital_type      vital_type_enum     NOT NULL,
    -- Normal operating range; values outside trigger warning alerts.
    min_value       double precision,
    max_value       double precision,
    -- Values outside critical range trigger emergency-level alerts.
    critical_min    double precision,
    critical_max    double precision,
    set_by          uuid                NOT NULL
        REFERENCES users (id) ON DELETE RESTRICT,
    created_at      timestamptz         NOT NULL DEFAULT now(),
    updated_at      timestamptz         NOT NULL DEFAULT now(),

    -- One threshold record per patient per vital sign.
    CONSTRAINT uq_vitals_thresholds_patient_vital
        UNIQUE (patient_id, vital_type)
);

COMMENT ON TABLE  vitals_thresholds            IS 'Per-patient vitals threshold overrides. Takes precedence over department-level defaults.';
COMMENT ON COLUMN vitals_thresholds.min_value  IS 'Low-end of normal range. Breach triggers warning alert.';
COMMENT ON COLUMN vitals_thresholds.max_value  IS 'High-end of normal range. Breach triggers warning alert.';
COMMENT ON COLUMN vitals_thresholds.critical_min IS 'Below this value triggers a critical/emergency alert.';
COMMENT ON COLUMN vitals_thresholds.critical_max IS 'Above this value triggers a critical/emergency alert.';

-- Lookup index for the UNIQUE constraint query pattern.
CREATE INDEX IF NOT EXISTS idx_vitals_thresholds_patient_id
    ON vitals_thresholds (patient_id);

CREATE INDEX IF NOT EXISTS idx_vitals_thresholds_organization_id
    ON vitals_thresholds (organization_id);
