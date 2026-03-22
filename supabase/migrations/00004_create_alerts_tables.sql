-- ============================================================
-- Migration: 00004_create_alerts_tables.sql
-- Purpose:   System-generated and manual alerts with notification
--            delivery tracking.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout.
-- ============================================================

-- ============================================================
-- alerts
-- ============================================================
CREATE TABLE IF NOT EXISTS alerts (
    id                  uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    patient_id          uuid                    NOT NULL
        REFERENCES patients (id) ON DELETE CASCADE,
    alert_type          alert_type_enum         NOT NULL,
    severity            alert_severity_enum     NOT NULL,
    title               text                    NOT NULL,
    message             text                    NOT NULL,
    -- Snapshot of the data that triggered the alert: threshold values,
    -- vitals readings at time of detection, report values, etc.
    trigger_data        jsonb                   NOT NULL DEFAULT '{}',
    status              alert_status_enum       NOT NULL DEFAULT 'active',
    acknowledged_by     uuid
        REFERENCES users (id) ON DELETE SET NULL,
    acknowledged_at     timestamptz,
    resolved_by         uuid
        REFERENCES users (id) ON DELETE SET NULL,
    resolved_at         timestamptz,
    resolution_notes    text,
    -- True when alert was escalated to a higher-severity response.
    escalated           boolean                 NOT NULL DEFAULT false,
    escalated_at        timestamptz,
    created_at          timestamptz             NOT NULL DEFAULT now(),
    updated_at          timestamptz             NOT NULL DEFAULT now()
);

COMMENT ON TABLE  alerts                  IS 'System-generated and manual clinical alerts with full lifecycle tracking.';
COMMENT ON COLUMN alerts.trigger_data     IS 'JSONB snapshot of triggering event: vitals readings, threshold breached, report values.';
COMMENT ON COLUMN alerts.escalated        IS 'True when the alert was escalated beyond its initial target audience.';

CREATE INDEX IF NOT EXISTS idx_alerts_organization_id
    ON alerts (organization_id);

CREATE INDEX IF NOT EXISTS idx_alerts_patient_id
    ON alerts (patient_id);

CREATE INDEX IF NOT EXISTS idx_alerts_severity
    ON alerts (severity);

CREATE INDEX IF NOT EXISTS idx_alerts_status
    ON alerts (status);

CREATE INDEX IF NOT EXISTS idx_alerts_created_at
    ON alerts (created_at DESC);

-- ============================================================
-- alert_notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS alert_notifications (
    id          uuid                        PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id    uuid                        NOT NULL
        REFERENCES alerts (id) ON DELETE CASCADE,
    user_id     uuid                        NOT NULL
        REFERENCES users (id) ON DELETE CASCADE,
    channel     notification_channel_enum   NOT NULL,
    sent_at     timestamptz                 NOT NULL DEFAULT now(),
    delivered   boolean                     NOT NULL DEFAULT false,
    read_at     timestamptz,
    -- Stores provider error message when delivery fails.
    error       text,
    -- No updated_at: this table is effectively append-only once delivered.
    created_at  timestamptz                 NOT NULL DEFAULT now()
);

COMMENT ON TABLE  alert_notifications        IS 'Tracks individual notification delivery attempts per alert and channel.';
COMMENT ON COLUMN alert_notifications.error  IS 'Provider error message (Twilio, SES, FCM) when delivered=false.';

CREATE INDEX IF NOT EXISTS idx_alert_notifications_alert_id
    ON alert_notifications (alert_id);

CREATE INDEX IF NOT EXISTS idx_alert_notifications_user_id
    ON alert_notifications (user_id);
