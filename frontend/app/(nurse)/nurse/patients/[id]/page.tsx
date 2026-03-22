"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Patient, VitalType } from "@/types";
import { patientsService } from "@/services/patients";
import { useVitals } from "@/hooks/useVitals";
import { VitalsCard } from "@/components/vitals/vitals-card";
import { VitalsChart } from "@/components/vitals/vitals-chart";
import { AlertList } from "@/components/alerts/alert-list";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingPage } from "@/components/ui/loading";
import { ArrowLeft, User, Phone, Heart } from "lucide-react";
import { calculateAge, formatDate } from "@/lib/utils";
import { PATIENT_STATUS_COLORS, PATIENT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAlerts } from "@/hooks/useAlerts";

const DISPLAYED_VITALS: VitalType[] = [
  VitalType.HeartRate,
  VitalType.BloodPressureSystolic,
  VitalType.OxygenSaturation,
  VitalType.Temperature,
  VitalType.RespiratoryRate,
  VitalType.BloodGlucose,
];

export default function NursePatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { snapshot, readings, isLoading: vitalsLoading } = useVitals(id);
  const { alerts } = useAlerts({ patient_id: id });

  useEffect(() => {
    patientsService
      .get(id)
      .then(setPatient)
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) return <LoadingPage message="Loading patient..." />;
  if (!patient) return <div className="text-sm text-error">Patient not found.</div>;

  const age = patient.date_of_birth ? calculateAge(patient.date_of_birth) : "?";
  const statusColor = PATIENT_STATUS_COLORS[patient.status];
  const statusLabel = PATIENT_STATUS_LABELS[patient.status];

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <Button variant="tertiary" size="sm" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardContent className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light flex-shrink-0">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-lg font-bold text-text-primary">
                  {patient.full_name ?? "Unknown"}
                </h1>
                <p className="text-sm text-text-muted">
                  {age}y &bull; {patient.gender} &bull; MRN: {patient.mrn}
                  {patient.blood_type ? ` &bull; ${patient.blood_type}` : ""}
                </p>
              </div>
              <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", statusColor)}>
                {statusLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-text-muted">
              {patient.bed_number && (
                <div className="flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" />
                  <span>Bed {patient.bed_number}</span>
                </div>
              )}
              {patient.phone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{patient.phone}</span>
                </div>
              )}
              {patient.admission_date && (
                <div>Admitted: {formatDate(patient.admission_date)}</div>
              )}
              {patient.emergency_contact_name && (
                <div>Emergency: {patient.emergency_contact_name}</div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-base font-semibold text-text-primary mb-3">Current Vitals</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {DISPLAYED_VITALS.map((vt) => (
            <VitalsCard
              key={vt}
              vitalType={vt}
              reading={snapshot?.[vt as keyof typeof snapshot] as any}
            />
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold text-text-primary mb-3">Vitals Trend (24h)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <VitalsChart readings={readings} vitalType={VitalType.HeartRate} />
          <VitalsChart readings={readings} vitalType={VitalType.OxygenSaturation} />
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold text-text-primary mb-3">Recent Alerts</h2>
        <AlertList alerts={alerts.slice(0, 5)} />
      </div>
    </div>
  );
}
