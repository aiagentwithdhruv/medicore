-- ============================================================
-- Migration: 00001_create_enums.sql
-- Purpose:   Create all PostgreSQL enum types for MediCore.
-- Idempotent: Uses DO $$ … END blocks so re-running is safe.
-- ============================================================

-- ---------------------
-- Identity & Access
-- ---------------------
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM (
        'patient',
        'nurse',
        'doctor',
        'lab_tech',
        'admin'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Patient
-- ---------------------
DO $$ BEGIN
    CREATE TYPE patient_status_enum AS ENUM (
        'active',
        'discharged',
        'transferred',
        'deceased'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE gender_enum AS ENUM (
        'male',
        'female',
        'other',
        'prefer_not_to_say'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Vitals
-- ---------------------
DO $$ BEGIN
    CREATE TYPE vital_type_enum AS ENUM (
        'heart_rate',
        'blood_pressure_systolic',
        'blood_pressure_diastolic',
        'spo2',
        'temperature',
        'respiratory_rate',
        'weight',
        'blood_glucose'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE vitals_source_enum AS ENUM (
        'manual',
        'device',
        'api'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Alerts
-- ---------------------
DO $$ BEGIN
    CREATE TYPE alert_severity_enum AS ENUM (
        'info',
        'warning',
        'critical',
        'emergency'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_status_enum AS ENUM (
        'active',
        'acknowledged',
        'resolved',
        'expired',
        'false_positive'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_type_enum AS ENUM (
        'vitals_anomaly',
        'report_critical',
        'symptom_emergency',
        'manual'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Reports
-- ---------------------
DO $$ BEGIN
    CREATE TYPE report_type_enum AS ENUM (
        'blood_work',
        'imaging',
        'pathology',
        'urinalysis',
        'ecg',
        'other'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE report_status_enum AS ENUM (
        'uploaded',
        'processing',
        'analyzed',
        'reviewed',
        'failed'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE review_status_enum AS ENUM (
        'pending',
        'validated',
        'modified',
        'rejected'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Symptom Analysis
-- ---------------------
DO $$ BEGIN
    CREATE TYPE urgency_enum AS ENUM (
        'emergency',
        'urgent',
        'routine',
        'self_care'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE recommended_action_enum AS ENUM (
        'emergency_visit',
        'schedule_appointment',
        'self_care',
        'monitor',
        'call_doctor'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Knowledge Base
-- ---------------------
DO $$ BEGIN
    CREATE TYPE document_status_enum AS ENUM (
        'pending',
        'processing',
        'ready',
        'failed'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE knowledge_source_enum AS ENUM (
        'upload',
        'url'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Notifications
-- ---------------------
DO $$ BEGIN
    CREATE TYPE notification_channel_enum AS ENUM (
        'in_app',
        'sms',
        'email',
        'push'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type_enum AS ENUM (
        'alert',
        'report_ready',
        'appointment_reminder',
        'shift_handoff',
        'system'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Compliance
-- ---------------------
DO $$ BEGIN
    CREATE TYPE consent_type_enum AS ENUM (
        'data_sharing',
        'ai_interaction',
        'research',
        'voice_recording'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Medical Records
-- ---------------------
DO $$ BEGIN
    CREATE TYPE medical_history_type_enum AS ENUM (
        'condition',
        'allergy',
        'medication',
        'surgery',
        'family_history'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE encounter_type_enum AS ENUM (
        'outpatient',
        'inpatient',
        'emergency',
        'telemedicine'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE encounter_status_enum AS ENUM (
        'scheduled',
        'in_progress',
        'completed',
        'cancelled'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------
-- Organization
-- ---------------------
DO $$ BEGIN
    CREATE TYPE org_type_enum AS ENUM (
        'hospital',
        'clinic',
        'telemedicine'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE subscription_tier_enum AS ENUM (
        'clinic',
        'hospital',
        'enterprise'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE department_type_enum AS ENUM (
        'general',
        'cardiology',
        'neurology',
        'orthopedics',
        'pediatrics',
        'icu',
        'emergency',
        'laboratory',
        'radiology',
        'other'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
