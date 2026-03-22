"use client";

import { useEffect, useState } from "react";
import { Patient } from "@/types";
import { patientsService } from "@/services/patients";
import { PatientCard } from "@/components/patients/patient-card";
import { LoadingPage } from "@/components/ui/loading";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Users, Search } from "lucide-react";

export default function NursePatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    patientsService
      .list({ per_page: 100 })
      .then((res) => setPatients(res.data))
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = patients.filter(
    (p) =>
      !search ||
      p.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      p.mrn.includes(search)
  );

  if (isLoading) return <LoadingPage message="Loading patients..." />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-text-primary">Patients</h1>
        <span className="text-sm text-text-muted">{patients.length} patients</span>
      </div>

      <div className="mb-4">
        <Input
          placeholder="Search by name or MRN..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients found"
          description={search ? "Try a different search term." : "No patients assigned."}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((patient) => (
            <PatientCard
              key={patient.id}
              patient={patient}
              href={`/nurse/patients/${patient.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
