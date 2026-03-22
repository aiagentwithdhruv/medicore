"use client";

import { Patient, VitalType, VitalsSnapshot } from "@/types";
import { VitalsCard } from "./vitals-card";
import { Badge } from "@/components/ui/badge";
import { PATIENT_STATUS_COLORS, PATIENT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { calculateAge } from "@/lib/utils";

const DISPLAYED_VITALS: VitalType[] = [
  VitalType.HeartRate,
  VitalType.BloodPressureSystolic,
  VitalType.OxygenSaturation,
  VitalType.Temperature,
  VitalType.RespiratoryRate,
  VitalType.BloodGlucose,
];

interface PatientVitalsRowProps {
  patient: Patient;
  snapshot?: VitalsSnapshot;
  onClick?: () => void;
}

function PatientVitalsRow({ patient, snapshot, onClick }: PatientVitalsRowProps) {
  const statusColor = PATIENT_STATUS_COLORS[patient.status];
  const statusLabel = PATIENT_STATUS_LABELS[patient.status];
  const age = patient.date_of_birth ? calculateAge(patient.date_of_birth) : "?";

  return (
    <div
      className={cn(
        "bg-surface border border-border rounded-lg p-4 space-y-3",
        onClick && "cursor-pointer hover:border-primary transition-colors"
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-text-primary">
            {patient.full_name ?? "Unknown Patient"}
          </p>
          <p className="text-xs text-text-muted">
            {age}y &bull; {patient.gender} &bull; MRN: {patient.mrn}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {patient.bed_number && (
            <span className="text-xs text-text-muted bg-bg px-2 py-1 rounded">
              Bed {patient.bed_number}
            </span>
          )}
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
              statusColor
            )}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {DISPLAYED_VITALS.map((vt) => (
          <VitalsCard
            key={vt}
            vitalType={vt}
            reading={snapshot?.[vt as keyof VitalsSnapshot] as any}
            className="text-xs"
          />
        ))}
      </div>
    </div>
  );
}

interface VitalsDashboardProps {
  patients: Patient[];
  snapshots: Record<string, VitalsSnapshot>;
  onPatientClick?: (patient: Patient) => void;
}

export function VitalsDashboard({ patients, snapshots, onPatientClick }: VitalsDashboardProps) {
  return (
    <div className="space-y-3">
      {patients.map((patient) => (
        <PatientVitalsRow
          key={patient.id}
          patient={patient}
          snapshot={snapshots[patient.id]}
          onClick={onPatientClick ? () => onPatientClick(patient) : undefined}
        />
      ))}
    </div>
  );
}
