-- ============================================================
-- Migration: 00012_create_updated_at_trigger.sql
-- Purpose:   Shared trigger function that keeps updated_at in
--            sync with wall-clock time on every UPDATE.
--            Applied to all tables that have an updated_at column.
-- Depends:   00002 through 00010.
-- Idempotent: CREATE OR REPLACE + DROP IF EXISTS + IF NOT EXISTS.
-- ============================================================

-- ============================================================
-- Trigger function
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION set_updated_at() IS 'Sets updated_at to now() before any UPDATE. Attached to all tables with an updated_at column.';

-- ============================================================
-- Helper macro: create the trigger if it does not already exist.
-- We use a DO block per table rather than a loop to keep things
-- explicit and easy to read / diff.
-- ============================================================

-- organizations
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_organizations'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_organizations
            BEFORE UPDATE ON organizations
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- users
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_users'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_users
            BEFORE UPDATE ON users
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- departments
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_departments'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_departments
            BEFORE UPDATE ON departments
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- patients
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_patients'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_patients
            BEFORE UPDATE ON patients
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- medical_history
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_medical_history'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_medical_history
            BEFORE UPDATE ON medical_history
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- encounters
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_encounters'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_encounters
            BEFORE UPDATE ON encounters
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- vitals_thresholds
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_vitals_thresholds'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_vitals_thresholds
            BEFORE UPDATE ON vitals_thresholds
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- alerts
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_alerts'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_alerts
            BEFORE UPDATE ON alerts
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- medical_reports
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_medical_reports'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_medical_reports
            BEFORE UPDATE ON medical_reports
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- knowledge_collections
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_knowledge_collections'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_knowledge_collections
            BEFORE UPDATE ON knowledge_collections
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- knowledge_documents
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_knowledge_documents'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_knowledge_documents
            BEFORE UPDATE ON knowledge_documents
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- notification_preferences
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_notification_preferences'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_notification_preferences
            BEFORE UPDATE ON notification_preferences
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- consent_records
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_set_updated_at_consent_records'
    ) THEN
        CREATE TRIGGER trg_set_updated_at_consent_records
            BEFORE UPDATE ON consent_records
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;
