"use client";

import { useEffect, useState } from "react";
import { MedicalHistory } from "@/types";
import { patientsService } from "@/services/patients";
import { MedicalHistoryView } from "@/components/patients/medical-history";
import { LoadingPage } from "@/components/ui/loading";

export default function PatientHistoryPage() {
  const [history, setHistory] = useState<MedicalHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    patientsService
      .getMyProfile()
      .then((patient) => patientsService.getHistory(patient.id))
      .then(setHistory)
      .catch(() => setError("Failed to load medical history"))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingPage message="Loading medical history..." />;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Medical History</h1>
        <p className="text-sm text-text-muted mt-1">
          Your recorded conditions, allergies, medications, and more
        </p>
      </div>

      {error ? (
        <div className="rounded-lg bg-error-light border border-error px-4 py-3">
          <p className="text-sm text-error">{error}</p>
        </div>
      ) : (
        <MedicalHistoryView history={history} />
      )}
    </div>
  );
}
