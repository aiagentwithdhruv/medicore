-- ============================================================
-- Migration: 00010_create_supporting_tables.sql
-- Purpose:   Supporting infrastructure: in-app notifications,
--            per-user notification preferences, and API key
--            management.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- ============================================================

-- ============================================================
-- notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id              uuid                        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                        NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    user_id         uuid                        NOT NULL
        REFERENCES users (id) ON DELETE CASCADE,
    type            notification_type_enum      NOT NULL,
    title           text                        NOT NULL,
    message         text                        NOT NULL,
    -- In-app deep link to the relevant resource, e.g. /alerts/abc123.
    link            text,
    read            boolean                     NOT NULL DEFAULT false,
    read_at         timestamptz,
    -- Append-only; no updated_at.
    created_at      timestamptz                 NOT NULL DEFAULT now()
);

COMMENT ON TABLE  notifications         IS 'In-app notification inbox for all users. Complements SMS and email channels.';
COMMENT ON COLUMN notifications.link    IS 'Frontend deep-link to the triggering resource. Null for system-wide announcements.';
COMMENT ON COLUMN notifications.read    IS 'True once the user has viewed the notification in-app.';

CREATE INDEX IF NOT EXISTS idx_notifications_user_id
    ON notifications (user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_organization_id
    ON notifications (organization_id);

CREATE INDEX IF NOT EXISTS idx_notifications_read
    ON notifications (read);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at
    ON notifications (created_at DESC);

-- ============================================================
-- notification_preferences
-- ============================================================
CREATE TABLE IF NOT EXISTS notification_preferences (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             uuid        NOT NULL
        REFERENCES users (id) ON DELETE CASCADE,
    organization_id     uuid        NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    alert_sms           boolean     NOT NULL DEFAULT true,
    alert_email         boolean     NOT NULL DEFAULT true,
    alert_push          boolean     NOT NULL DEFAULT true,
    -- Time-of-day window during which non-emergency notifications are suppressed.
    quiet_hours_start   time,
    quiet_hours_end     time,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT uq_notification_prefs_user_org UNIQUE (user_id, organization_id)
);

COMMENT ON TABLE  notification_preferences                  IS 'Per-user, per-organization notification channel preferences.';
COMMENT ON COLUMN notification_preferences.quiet_hours_start IS 'Start of quiet window (local time). Notifications are batched until quiet_hours_end.';
COMMENT ON COLUMN notification_preferences.quiet_hours_end   IS 'End of quiet window. Emergency alerts always bypass quiet hours.';

CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id
    ON notification_preferences (user_id);

-- ============================================================
-- api_keys
-- ============================================================
CREATE TABLE IF NOT EXISTS api_keys (
    id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid        NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    name            text        NOT NULL,
    -- Bcrypt or SHA-256 hash of the actual key — plaintext never stored.
    key_hash        text        NOT NULL UNIQUE,
    -- JSONB array of permitted scope strings: ['vitals:write', 'reports:read'].
    scopes          jsonb       NOT NULL DEFAULT '[]',
    expires_at      timestamptz,
    created_by      uuid        NOT NULL
        REFERENCES users (id) ON DELETE RESTRICT,
    -- Append-only base record; last_used_at updated on each authenticated call.
    created_at      timestamptz NOT NULL DEFAULT now(),
    last_used_at    timestamptz
);

COMMENT ON TABLE  api_keys               IS 'API keys for external EHR/EMR integrations and IoT device ingestion.';
COMMENT ON COLUMN api_keys.key_hash      IS 'SHA-256 or bcrypt hash of the raw API key. Raw key shown only at creation time and never persisted.';
COMMENT ON COLUMN api_keys.scopes        IS 'JSONB array of permitted scope strings, e.g. ["vitals:write", "reports:read", "patients:read"].';
COMMENT ON COLUMN api_keys.last_used_at  IS 'Updated on every successful authenticated API call for activity monitoring.';

CREATE INDEX IF NOT EXISTS idx_api_keys_organization_id
    ON api_keys (organization_id);

CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash
    ON api_keys (key_hash);
