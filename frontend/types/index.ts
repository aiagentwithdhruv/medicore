// ─── Enums ────────────────────────────────────────────────────────────────────

export enum UserRole {
  Patient = "patient",
  Nurse = "nurse",
  Doctor = "doctor",
  Lab = "lab",
  Admin = "admin",
}

export enum PatientStatus {
  Active = "active",
  Discharged = "discharged",
  Critical = "critical",
  Stable = "stable",
  Monitoring = "monitoring",
}

export enum VitalType {
  HeartRate = "heart_rate",
  BloodPressureSystolic = "blood_pressure_systolic",
  BloodPressureDiastolic = "blood_pressure_diastolic",
  Temperature = "temperature",
  OxygenSaturation = "oxygen_saturation",
  RespiratoryRate = "respiratory_rate",
  BloodGlucose = "blood_glucose",
  Weight = "weight",
}

export enum AlertSeverity {
  Info = "info",
  Warning = "warning",
  Critical = "critical",
  Emergency = "emergency",
}

export enum AlertStatus {
  Active = "active",
  Acknowledged = "acknowledged",
  Resolved = "resolved",
  Escalated = "escalated",
}

export enum ReportType {
  BloodTest = "blood_test",
  Urinalysis = "urinalysis",
  Imaging = "imaging",
  Ecg = "ecg",
  Pathology = "pathology",
  Microbiology = "microbiology",
  Other = "other",
}

export enum ReportStatus {
  Pending = "pending",
  Processing = "processing",
  Analyzed = "analyzed",
  Reviewed = "reviewed",
  Error = "error",
}

export enum UrgencyLevel {
  Emergency = "emergency",
  Urgent = "urgent",
  Routine = "routine",
  SelfCare = "self_care",
}

// ─── Core Entities ────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department_id?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  organization_id: string;
  head_doctor_id?: string;
  is_active: boolean;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  is_active: boolean;
  created_at: string;
}

export interface Patient {
  id: string;
  user_id: string;
  mrn: string;
  date_of_birth: string;
  gender: "male" | "female" | "other";
  blood_type?: string;
  phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  department_id?: string;
  assigned_doctor_id?: string;
  status: PatientStatus;
  admission_date?: string;
  discharge_date?: string;
  bed_number?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  full_name?: string;
  email?: string;
  department?: Department;
  assigned_doctor?: User;
}

export interface MedicalHistory {
  id: string;
  patient_id: string;
  type: "condition" | "allergy" | "medication" | "surgery" | "family_history";
  title: string;
  description?: string;
  icd10_code?: string;
  start_date?: string;
  end_date?: string;
  severity?: "mild" | "moderate" | "severe";
  status: "active" | "resolved" | "managed";
  notes?: string;
  recorded_by_id: string;
  created_at: string;
  updated_at: string;
}

export interface Encounter {
  id: string;
  patient_id: string;
  doctor_id: string;
  department_id?: string;
  encounter_type: "outpatient" | "inpatient" | "emergency" | "telemedicine";
  chief_complaint?: string;
  diagnosis?: string;
  icd10_codes?: string[];
  notes?: string;
  prescriptions?: Prescription[];
  encounter_date: string;
  created_at: string;
  updated_at: string;
  doctor?: User;
}

export interface Prescription {
  medication: string;
  dosage: string;
  frequency: string;
  duration?: string;
  instructions?: string;
}

// ─── Vitals ───────────────────────────────────────────────────────────────────

export interface VitalReading {
  id: string;
  patient_id: string;
  vital_type: VitalType;
  value: number;
  unit: string;
  recorded_at: string;
  recorded_by_id: string;
  device_id?: string;
  is_manual: boolean;
  notes?: string;
  is_abnormal: boolean;
  reference_range_min?: number;
  reference_range_max?: number;
}

export interface VitalsSnapshot {
  patient_id: string;
  heart_rate?: VitalReading;
  blood_pressure_systolic?: VitalReading;
  blood_pressure_diastolic?: VitalReading;
  temperature?: VitalReading;
  oxygen_saturation?: VitalReading;
  respiratory_rate?: VitalReading;
  blood_glucose?: VitalReading;
  weight?: VitalReading;
  recorded_at: string;
}

export interface VitalsTrend {
  vital_type: VitalType;
  readings: VitalReading[];
  average: number;
  min: number;
  max: number;
  trend: "improving" | "worsening" | "stable";
  period_hours: number;
}

// ─── Alerts ───────────────────────────────────────────────────────────────────

export interface Alert {
  id: string;
  patient_id: string;
  vital_reading_id?: string;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  vital_type?: VitalType;
  vital_value?: number;
  threshold_exceeded?: string;
  acknowledged_by_id?: string;
  acknowledged_at?: string;
  resolved_by_id?: string;
  resolved_at?: string;
  escalated_to_id?: string;
  escalated_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  acknowledged_by?: User;
  resolved_by?: User;
}

export interface AlertNotification {
  alert_id: string;
  user_id: string;
  notified_at: string;
  channel: "in_app" | "sms" | "email" | "push";
  is_read: boolean;
}

export interface AlertStats {
  total_active: number;
  by_severity: Record<AlertSeverity, number>;
  acknowledged_last_hour: number;
  resolved_last_24h: number;
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export interface MedicalReport {
  id: string;
  patient_id: string;
  uploaded_by_id: string;
  report_type: ReportType;
  title: string;
  file_url: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  status: ReportStatus;
  lab_name?: string;
  report_date?: string;
  reviewed_by_id?: string;
  reviewed_at?: string;
  doctor_notes?: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  uploaded_by?: User;
  reviewed_by?: User;
  analysis?: ReportAnalysis;
}

export interface ReportAnalysis {
  id: string;
  report_id: string;
  patient_summary: string;
  doctor_summary: string;
  key_findings: string[];
  abnormal_values: AbnormalValue[];
  recommendations: string[];
  follow_up_required: boolean;
  follow_up_timeframe?: string;
  confidence_score: number;
  analyzed_at: string;
  model_version: string;
}

export interface AbnormalValue {
  parameter: string;
  value: string;
  unit?: string;
  reference_range: string;
  severity: "mild" | "moderate" | "severe" | "critical";
  clinical_significance: string;
}

// ─── Symptoms ────────────────────────────────────────────────────────────────

export interface SymptomAnalysis {
  id: string;
  patient_id: string;
  symptoms: string[];
  duration?: string;
  severity?: "mild" | "moderate" | "severe";
  additional_context?: string;
  possible_conditions: PossibleCondition[];
  urgency_level: UrgencyLevel;
  urgency_reason: string;
  immediate_actions: string[];
  follow_up_questions: string[];
  disclaimer: string;
  analyzed_at: string;
  model_version: string;
}

export interface PossibleCondition {
  name: string;
  icd10_code?: string;
  confidence: number;
  description: string;
  symptoms_match: string[];
  treatment_overview?: string;
  when_to_seek_care?: string;
}

// ─── Knowledge Base ───────────────────────────────────────────────────────────

export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  source?: string;
  uploaded_by_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  uploaded_by?: User;
}

export interface KnowledgeSearchResult {
  document: KnowledgeDocument;
  relevance_score: number;
  matched_excerpt: string;
}

// ─── Notifications ────────────────────────────────────────────────────────────

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "alert" | "report" | "appointment" | "system" | "message";
  reference_id?: string;
  reference_type?: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  user_id: string;
  email_alerts: boolean;
  sms_alerts: boolean;
  push_alerts: boolean;
  critical_only: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
}

// ─── Audit ────────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  changes?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  user?: User;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface ApiError {
  detail: string;
  code?: string;
  field_errors?: Record<string, string[]>;
}

// ─── Auth Types ───────────────────────────────────────────────────────────────

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  department_id?: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface AuthSession {
  user: User;
  tokens: AuthTokens;
}
