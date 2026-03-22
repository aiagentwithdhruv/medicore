-- ============================================================
-- Migration: 00002_create_core_tables.sql
-- Purpose:   Core entity tables: organizations, users,
--            departments, patients, medical_history, encounters.
-- Depends:   00001_create_enums.sql
-- Idempotent: All CREATE TABLE statements use IF NOT EXISTS.
-- ============================================================

-- ============================================================
-- organizations
-- ============================================================
CREATE TABLE IF NOT EXISTS organizations (
    id                  uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
    name                text            NOT NULL,
    slug                text            NOT NULL UNIQUE,
    type                org_type_enum   NOT NULL,
    -- AI config, alert defaults, working hours, notification routing.
    settings            jsonb           NOT NULL DEFAULT '{}',
    subscription_tier   subscription_tier_enum NOT NULL DEFAULT 'clinic',
    created_at          timestamptz     NOT NULL DEFAULT now(),
    updated_at          timestamptz     NOT NULL DEFAULT now()
);

COMMENT ON TABLE  organizations               IS 'Multi-tenant isolation — one row per hospital or clinic.';
COMMENT ON COLUMN organizations.settings      IS 'JSONB bag: ai_config, alert_defaults, working_hours, notification_routing.';
COMMENT ON COLUMN organizations.slug          IS 'URL-safe unique identifier used in routing and subdomains.';

CREATE INDEX IF NOT EXISTS idx_organizations_slug
    ON organizations (slug);

-- ============================================================
-- departments
-- Created before users so users.department_id FK can reference it.
-- ============================================================
CREATE TABLE IF NOT EXISTS departments (
    id                  uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    name                text                    NOT NULL,
    type                department_type_enum    NOT NULL,
    -- Custom vitals thresholds that override system defaults for this department.
    vitals_thresholds   jsonb                   NOT NULL DEFAULT '{}',
    -- Defines which roles/users receive alerts generated in this department.
    alert_routing       jsonb                   NOT NULL DEFAULT '{}',
    -- Set after doctors are created; nullable to avoid circular FK.
    head_doctor_id      uuid                    REFERENCES users (id) ON DELETE SET NULL
        DEFERRABLE INITIALLY DEFERRED,
    created_at          timestamptz             NOT NULL DEFAULT now(),
    updated_at          timestamptz             NOT NULL DEFAULT now()
);

COMMENT ON TABLE  departments                   IS 'Hospital departments/wards with department-level AI configuration.';
COMMENT ON COLUMN departments.vitals_thresholds IS 'Department-wide vitals thresholds; overridden per patient in vitals_thresholds table.';
COMMENT ON COLUMN departments.alert_routing     IS 'JSON map of role/user IDs to receive department alerts.';

CREATE INDEX IF NOT EXISTS idx_departments_organization_id
    ON departments (organization_id);

-- ============================================================
-- users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id              uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid            NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    email           text            NOT NULL,
    display_name    text            NOT NULL,
    role            user_role_enum  NOT NULL,
    department_id   uuid
        REFERENCES departments (id) ON DELETE SET NULL,
    -- PHI: phone is encrypted at application level (AES-256).
    phone           text,
    is_active       boolean         NOT NULL DEFAULT true,
    -- Arbitrary metadata bag: preferences, avatar_url, etc.
    metadata        jsonb           NOT NULL DEFAULT '{}',
    last_login_at   timestamptz,
    created_at      timestamptz     NOT NULL DEFAULT now(),
    updated_at      timestamptz     NOT NULL DEFAULT now(),

    -- One email address per organization.
    CONSTRAINT uq_users_org_email UNIQUE (organization_id, email)
);

COMMENT ON COLUMN users.phone IS 'PHI - encrypted at application level (AES-256) before storage.';

CREATE INDEX IF NOT EXISTS idx_users_organization_id
    ON users (organization_id);

CREATE INDEX IF NOT EXISTS idx_users_email
    ON users (email);

CREATE INDEX IF NOT EXISTS idx_users_role
    ON users (role);

CREATE INDEX IF NOT EXISTS idx_users_department_id
    ON users (department_id);

-- Now that users exists, add the FK constraint on departments.head_doctor_id
-- if it doesn't already exist (safe to run multiple times via DO block).
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM   pg_constraint
        WHERE  conname = 'fk_departments_head_doctor'
    ) THEN
        ALTER TABLE departments
            ADD CONSTRAINT fk_departments_head_doctor
            FOREIGN KEY (head_doctor_id)
            REFERENCES users (id)
            ON DELETE SET NULL
            DEFERRABLE INITIALLY DEFERRED;
    END IF;
END $$;

-- ============================================================
-- patients
-- ============================================================
CREATE TABLE IF NOT EXISTS patients (
    id                  uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    -- Nullable: patients without portal access have no user record.
    user_id             uuid
        REFERENCES users (id) ON DELETE SET NULL,
    -- External EHR/EMR identifier for integration purposes.
    external_id         text,
    -- PHI fields — all encrypted at application level (AES-256).
    first_name          text                    NOT NULL,
    last_name           text                    NOT NULL,
    date_of_birth       date                    NOT NULL,
    gender              gender_enum             NOT NULL,
    blood_type          text,
    phone               text,
    email               text,
    -- JSON object: {name, relationship, phone, address} — encrypted.
    emergency_contact   jsonb,
    department_id       uuid
        REFERENCES departments (id) ON DELETE SET NULL,
    ward                text,
    bed                 text,
    status              patient_status_enum     NOT NULL DEFAULT 'active',
    -- Flexible metadata: insurance_id, allergies_quick_access, etc.
    metadata            jsonb                   NOT NULL DEFAULT '{}',
    created_at          timestamptz             NOT NULL DEFAULT now(),
    updated_at          timestamptz             NOT NULL DEFAULT now()
);

COMMENT ON TABLE  patients                    IS 'Patient records. PHI columns are encrypted at the application layer before writing.';
COMMENT ON COLUMN patients.first_name         IS 'PHI - encrypted at application level (AES-256).';
COMMENT ON COLUMN patients.last_name          IS 'PHI - encrypted at application level (AES-256).';
COMMENT ON COLUMN patients.date_of_birth      IS 'PHI - encrypted at application level (AES-256).';
COMMENT ON COLUMN patients.phone              IS 'PHI - encrypted at application level (AES-256).';
COMMENT ON COLUMN patients.email              IS 'PHI - encrypted at application level (AES-256).';
COMMENT ON COLUMN patients.emergency_contact  IS 'PHI - encrypted at application level (AES-256).';
COMMENT ON COLUMN patients.external_id        IS 'EHR/EMR system patient identifier for bidirectional integration.';
COMMENT ON COLUMN patients.blood_type         IS 'ABO/Rh blood group. Not encrypted (not directly identifying).';

CREATE INDEX IF NOT EXISTS idx_patients_organization_id
    ON patients (organization_id);

CREATE INDEX IF NOT EXISTS idx_patients_user_id
    ON patients (user_id);

CREATE INDEX IF NOT EXISTS idx_patients_external_id
    ON patients (external_id);

CREATE INDEX IF NOT EXISTS idx_patients_department_id
    ON patients (department_id);

CREATE INDEX IF NOT EXISTS idx_patients_status
    ON patients (status);

CREATE INDEX IF NOT EXISTS idx_patients_created_at
    ON patients (created_at DESC);

-- ============================================================
-- medical_history
-- ============================================================
CREATE TABLE IF NOT EXISTS medical_history (
    id              uuid                        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                        NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id      uuid                        NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    type            medical_history_type_enum   NOT NULL,
    name            text                        NOT NULL,
    -- Flexible structured data: dosage, frequency, severity, onset_date, etc.
    details         jsonb                       NOT NULL DEFAULT '{}',
    -- Free-form status: 'active', 'resolved', 'discontinued', 'remission'.
    status          text                        NOT NULL DEFAULT 'active',
    start_date      date,
    end_date        date,
    recorded_by     uuid                        NOT NULL
        REFERENCES users (id) ON DELETE RESTRICT,
    created_at      timestamptz                 NOT NULL DEFAULT now(),
    updated_at      timestamptz                 NOT NULL DEFAULT now()
);

COMMENT ON TABLE  medical_history           IS 'Patient medical history: conditions, allergies, medications, surgeries, family history.';
COMMENT ON COLUMN medical_history.details   IS 'JSONB bag for type-specific data (dosage, frequency, severity, onset, reaction, etc.).';
COMMENT ON COLUMN medical_history.status    IS 'Free-form lifecycle state: active | resolved | discontinued | remission.';

CREATE INDEX IF NOT EXISTS idx_medical_history_patient_id
    ON medical_history (patient_id);

CREATE INDEX IF NOT EXISTS idx_medical_history_organization_id
    ON medical_history (organization_id);

CREATE INDEX IF NOT EXISTS idx_medical_history_type
    ON medical_history (type);

CREATE INDEX IF NOT EXISTS idx_medical_history_status
    ON medical_history (status);

-- ============================================================
-- encounters
-- ============================================================
CREATE TABLE IF NOT EXISTS encounters (
    id              uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id      uuid                    NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    doctor_id       uuid
        REFERENCES users (id) ON DELETE SET NULL,
    nurse_id        uuid
        REFERENCES users (id) ON DELETE SET NULL,
    encounter_type  encounter_type_enum     NOT NULL,
    department_id   uuid
        REFERENCES departments (id) ON DELETE SET NULL,
    status          encounter_status_enum   NOT NULL DEFAULT 'scheduled',
    chief_complaint text                    NOT NULL,
    notes           text,
    -- Structured diagnosis: [{icd10, description, certainty}].
    diagnosis       jsonb,
    -- Treatment plan with medications, procedures, follow-up.
    treatment_plan  jsonb,
    started_at      timestamptz             NOT NULL DEFAULT now(),
    ended_at        timestamptz,
    created_at      timestamptz             NOT NULL DEFAULT now(),
    updated_at      timestamptz             NOT NULL DEFAULT now()
);

COMMENT ON TABLE  encounters               IS 'Patient visits (outpatient, inpatient, emergency, telemedicine).';
COMMENT ON COLUMN encounters.diagnosis     IS 'JSONB array of {icd10, description, certainty} diagnosis objects.';
COMMENT ON COLUMN encounters.treatment_plan IS 'JSONB: medications, procedures, referrals, follow-up schedule.';

CREATE INDEX IF NOT EXISTS idx_encounters_patient_id
    ON encounters (patient_id);

CREATE INDEX IF NOT EXISTS idx_encounters_organization_id
    ON encounters (organization_id);

CREATE INDEX IF NOT EXISTS idx_encounters_doctor_id
    ON encounters (doctor_id);

CREATE INDEX IF NOT EXISTS idx_encounters_status
    ON encounters (status);

CREATE INDEX IF NOT EXISTS idx_encounters_started_at
    ON encounters (started_at DESC);
