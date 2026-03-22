"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Patient, MedicalHistory, VitalType } from "@/types";
import { patientsService } from "@/services/patients";
import { useVitals } from "@/hooks/useVitals";
import { VitalsCard } from "@/components/vitals/vitals-card";
import { VitalsChart } from "@/components/vitals/vitals-chart";
import { MedicalHistoryView } from "@/components/patients/medical-history";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingPage } from "@/components/ui/loading";
import { ArrowLeft, User } from "lucide-react";
import { calculateAge, formatDate } from "@/lib/utils";
import { PATIENT_STATUS_COLORS, PATIENT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const DISPLAYED_VITALS: VitalType[] = [
  VitalType.HeartRate,
  VitalType.BloodPressureSystolic,
  VitalType.OxygenSaturation,
  VitalType.Temperature,
];

export default function DoctorPatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [history, setHistory] = useState<MedicalHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { snapshot, readings } = useVitals(id);
  const [activeTab, setActiveTab] = useState<"vitals" | "history">("vitals");

  useEffect(() => {
    Promise.all([patientsService.get(id), patientsService.getHistory(id)])
      .then(([p, h]) => {
        setPatient(p);
        setHistory(h);
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) return <LoadingPage />;
  if (!patient) return <p className="text-sm text-error">Patient not found.</p>;

  const age = patient.date_of_birth ? calculateAge(patient.date_of_birth) : "?";

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <Button variant="tertiary" size="sm" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <Card>
        <CardContent className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-lg font-bold">{patient.full_name}</h1>
                <p className="text-sm text-text-muted">
                  {age}y &bull; {patient.gender} &bull; MRN: {patient.mrn}
                  {patient.blood_type ? ` &bull; ${patient.blood_type}` : ""}
                </p>
              </div>
              <span className={cn("text-xs font-medium rounded-full px-2 py-0.5", PATIENT_STATUS_COLORS[patient.status])}>
                {PATIENT_STATUS_LABELS[patient.status]}
              </span>
            </div>
            {patient.admission_date && (
              <p className="text-xs text-text-muted mt-2">Admitted: {formatDate(patient.admission_date)}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex border-b border-border">
        {(["vitals", "history"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-2 text-sm font-medium capitalize transition-colors",
              activeTab === tab
                ? "border-b-2 border-primary text-primary"
                : "text-text-muted hover:text-text-primary"
            )}
          >
            {tab === "vitals" ? "Vitals & Monitoring" : "Medical History"}
          </button>
        ))}
      </div>

      {activeTab === "vitals" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DISPLAYED_VITALS.map((vt) => (
              <VitalsCard key={vt} vitalType={vt} reading={snapshot?.[vt as keyof typeof snapshot] as any} />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <VitalsChart readings={readings} vitalType={VitalType.HeartRate} />
            <VitalsChart readings={readings} vitalType={VitalType.BloodPressureSystolic} />
          </div>
        </div>
      )}

      {activeTab === "history" && <MedicalHistoryView history={history} />}
    </div>
  );
}
