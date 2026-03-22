"use client";

import { useState, useEffect } from "react";
import { Patient } from "@/types";
import { patientsService } from "@/services/patients";
import { ReportUploader } from "@/components/reports/report-uploader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { LoadingPage } from "@/components/ui/loading";

export default function LabUploadPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    patientsService
      .list({ per_page: 200 })
      .then((res) => setPatients(res.data))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingPage message="Loading patients..." />;

  const patientOptions = [
    { value: "", label: "Select a patient..." },
    ...patients.map((p) => ({
      value: p.id,
      label: `${p.full_name ?? "Unknown"} — MRN: ${p.mrn}`,
    })),
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Upload Lab Report</h1>
        <p className="text-sm text-text-muted mt-1">
          Upload lab reports for AI analysis and physician review
        </p>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Select Patient</CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              options={patientOptions}
            />
          </CardContent>
        </Card>

        {selectedPatientId && (
          <Card>
            <CardHeader>
              <CardTitle>Report File</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportUploader
                key={selectedPatientId}
                patientId={selectedPatientId}
                onUploaded={() => setSelectedPatientId("")}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
