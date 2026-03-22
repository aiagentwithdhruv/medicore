import { User, MapPin, Heart } from "lucide-react";
import { Patient } from "@/types";
import { Card } from "@/components/ui/card";
import { PATIENT_STATUS_COLORS, PATIENT_STATUS_LABELS } from "@/lib/constants";
import { calculateAge, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface PatientCardProps {
  patient: Patient;
  href?: string;
  onClick?: () => void;
}

export function PatientCard({ patient, href, onClick }: PatientCardProps) {
  const statusColor = PATIENT_STATUS_COLORS[patient.status];
  const statusLabel = PATIENT_STATUS_LABELS[patient.status];
  const age = patient.date_of_birth ? calculateAge(patient.date_of_birth) : null;

  const content = (
    <Card
      className={cn(
        "hover:border-primary transition-colors",
        (href || onClick) && "cursor-pointer"
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light flex-shrink-0">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">
              {patient.full_name ?? "Unknown Patient"}
            </p>
            <p className="text-xs text-text-muted">
              {age !== null ? `${age}y` : "Age unknown"} &bull;{" "}
              {patient.gender} &bull; MRN: {patient.mrn}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0",
            statusColor
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-text-muted">
        {patient.department && (
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            <span>{patient.department.name}</span>
          </div>
        )}
        {patient.bed_number && (
          <div className="flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5" />
            <span>Bed {patient.bed_number}</span>
          </div>
        )}
        {patient.assigned_doctor && (
          <div className="flex items-center gap-1.5 col-span-2">
            <User className="h-3.5 w-3.5" />
            <span>Dr. {patient.assigned_doctor.full_name}</span>
          </div>
        )}
        {patient.admission_date && (
          <div className="text-xs text-text-muted col-span-2">
            Admitted: {formatDate(patient.admission_date)}
          </div>
        )}
      </div>
    </Card>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }
  return content;
}
