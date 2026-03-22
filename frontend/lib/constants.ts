import { AlertSeverity, PatientStatus, UserRole, VitalType, UrgencyLevel } from "@/types";

// ─── Alert Severity ───────────────────────────────────────────────────────────

export const ALERT_SEVERITY_COLORS: Record<AlertSeverity, string> = {
  [AlertSeverity.Info]: "bg-blue-50 text-blue-700 border-blue-200",
  [AlertSeverity.Warning]: "bg-warning-light text-warning-dark border-warning",
  [AlertSeverity.Critical]: "bg-error-light text-error-dark border-error",
  [AlertSeverity.Emergency]: "bg-emergency text-white border-emergency-dark",
};

export const ALERT_SEVERITY_BADGE: Record<AlertSeverity, string> = {
  [AlertSeverity.Info]: "bg-blue-100 text-blue-700",
  [AlertSeverity.Warning]: "bg-warning-light text-warning-dark",
  [AlertSeverity.Critical]: "bg-error-light text-error",
  [AlertSeverity.Emergency]: "bg-emergency text-white",
};

export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  [AlertSeverity.Info]: "Info",
  [AlertSeverity.Warning]: "Warning",
  [AlertSeverity.Critical]: "Critical",
  [AlertSeverity.Emergency]: "Emergency",
};

// ─── Vital Type Labels ────────────────────────────────────────────────────────

export const VITAL_TYPE_LABELS: Record<VitalType, string> = {
  [VitalType.HeartRate]: "Heart Rate",
  [VitalType.BloodPressureSystolic]: "Systolic BP",
  [VitalType.BloodPressureDiastolic]: "Diastolic BP",
  [VitalType.Temperature]: "Temperature",
  [VitalType.OxygenSaturation]: "SpO2",
  [VitalType.RespiratoryRate]: "Respiratory Rate",
  [VitalType.BloodGlucose]: "Blood Glucose",
  [VitalType.Weight]: "Weight",
};

export const VITAL_TYPE_COLORS: Record<VitalType, string> = {
  [VitalType.HeartRate]: "#EF4444",
  [VitalType.BloodPressureSystolic]: "#8B5CF6",
  [VitalType.BloodPressureDiastolic]: "#A78BFA",
  [VitalType.Temperature]: "#F97316",
  [VitalType.OxygenSaturation]: "#0EA5E9",
  [VitalType.RespiratoryRate]: "#10B981",
  [VitalType.BloodGlucose]: "#F59E0B",
  [VitalType.Weight]: "#6B7280",
};

// ─── Normal Ranges ────────────────────────────────────────────────────────────

export const VITAL_NORMAL_RANGES: Record<VitalType, { min: number; max: number }> = {
  [VitalType.HeartRate]: { min: 60, max: 100 },
  [VitalType.BloodPressureSystolic]: { min: 90, max: 140 },
  [VitalType.BloodPressureDiastolic]: { min: 60, max: 90 },
  [VitalType.Temperature]: { min: 36.1, max: 37.2 },
  [VitalType.OxygenSaturation]: { min: 95, max: 100 },
  [VitalType.RespiratoryRate]: { min: 12, max: 20 },
  [VitalType.BloodGlucose]: { min: 70, max: 140 },
  [VitalType.Weight]: { min: 0, max: 999 },
};

// ─── Role Labels ──────────────────────────────────────────────────────────────

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.Patient]: "Patient",
  [UserRole.Nurse]: "Nurse",
  [UserRole.Doctor]: "Doctor",
  [UserRole.Lab]: "Lab Technician",
  [UserRole.Admin]: "Administrator",
};

export const ROLE_BADGE_COLORS: Record<UserRole, string> = {
  [UserRole.Patient]: "bg-blue-100 text-blue-700",
  [UserRole.Nurse]: "bg-green-100 text-green-700",
  [UserRole.Doctor]: "bg-purple-100 text-purple-700",
  [UserRole.Lab]: "bg-orange-100 text-orange-700",
  [UserRole.Admin]: "bg-gray-100 text-gray-700",
};

// ─── Patient Status ───────────────────────────────────────────────────────────

export const PATIENT_STATUS_LABELS: Record<PatientStatus, string> = {
  [PatientStatus.Active]: "Active",
  [PatientStatus.Discharged]: "Discharged",
  [PatientStatus.Critical]: "Critical",
  [PatientStatus.Stable]: "Stable",
  [PatientStatus.Monitoring]: "Monitoring",
};

export const PATIENT_STATUS_COLORS: Record<PatientStatus, string> = {
  [PatientStatus.Active]: "bg-blue-100 text-blue-700",
  [PatientStatus.Discharged]: "bg-gray-100 text-gray-700",
  [PatientStatus.Critical]: "bg-error-light text-error",
  [PatientStatus.Stable]: "bg-success-light text-success",
  [PatientStatus.Monitoring]: "bg-warning-light text-warning-dark",
};

// ─── Urgency Level ────────────────────────────────────────────────────────────

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  [UrgencyLevel.Emergency]: "Emergency",
  [UrgencyLevel.Urgent]: "Urgent",
  [UrgencyLevel.Routine]: "Routine",
  [UrgencyLevel.SelfCare]: "Self-Care",
};

export const URGENCY_COLORS: Record<UrgencyLevel, string> = {
  [UrgencyLevel.Emergency]: "bg-emergency text-white",
  [UrgencyLevel.Urgent]: "bg-warning-light text-warning-dark",
  [UrgencyLevel.Routine]: "bg-primary-light text-primary-dark",
  [UrgencyLevel.SelfCare]: "bg-success-light text-success-dark",
};

// ─── Navigation ───────────────────────────────────────────────────────────────

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  [UserRole.Patient]: "/symptoms",
  [UserRole.Nurse]: "/nurse/dashboard",
  [UserRole.Doctor]: "/doctor/dashboard",
  [UserRole.Lab]: "/lab/upload",
  [UserRole.Admin]: "/admin/dashboard",
};

// ─── Pagination ───────────────────────────────────────────────────────────────

export const DEFAULT_PAGE_SIZE = 20;

// ─── WebSocket Events ─────────────────────────────────────────────────────────

export const WS_EVENTS = {
  VITAL_READING: "vital_reading",
  ALERT_CREATED: "alert_created",
  ALERT_UPDATED: "alert_updated",
  PATIENT_STATUS_CHANGED: "patient_status_changed",
  REPORT_ANALYZED: "report_analyzed",
  NOTIFICATION: "notification",
} as const;
