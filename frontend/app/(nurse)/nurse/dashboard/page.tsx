"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Patient, VitalsSnapshot } from "@/types";
import { patientsService } from "@/services/patients";
import { vitalsService } from "@/services/vitals";
import { alertsService } from "@/services/alerts";
import { VitalsDashboard } from "@/components/vitals/vitals-dashboard";
import { AlertBanner } from "@/components/alerts/alert-banner";
import { LoadingPage } from "@/components/ui/loading";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Users, AlertTriangle, Activity } from "lucide-react";
import { useAlerts } from "@/hooks/useAlerts";
import { AlertStatus } from "@/types";

export default function NurseDashboardPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [snapshots, setSnapshots] = useState<Record<string, VitalsSnapshot>>({});
  const [isLoading, setIsLoading] = useState(true);
  const { activeAlerts, stats } = useAlerts({ status: AlertStatus.Active });

  useEffect(() => {
    const load = async () => {
      try {
        const patientsRes = await patientsService.list({ per_page: 50 });
        const patientList = patientsRes.data;
        setPatients(patientList);

        if (patientList.length > 0) {
          const ids = patientList.map((p) => p.id);
          const snapshotsData = await vitalsService.getForMultiplePatients(ids);
          setSnapshots(snapshotsData);
        }
      } catch {
        // non-critical
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  if (isLoading) return <LoadingPage message="Loading dashboard..." />;

  return (
    <div className="space-y-4">
      <AlertBanner
        alerts={activeAlerts}
        onViewAll={() => router.push("/nurse/alerts")}
      />

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{patients.length}</p>
              <p className="text-xs text-text-muted">Active Patients</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-error-light">
              <AlertTriangle className="h-5 w-5 text-error" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">
                {stats?.total_active ?? 0}
              </p>
              <p className="text-xs text-text-muted">Active Alerts</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-light">
              <Activity className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">
                {Object.keys(snapshots).length}
              </p>
              <p className="text-xs text-text-muted">Monitored Vitals</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-base font-semibold text-text-primary mb-3">Patient Vitals Monitor</h2>
        <VitalsDashboard
          patients={patients}
          snapshots={snapshots}
          onPatientClick={(p) => router.push(`/nurse/patients/${p.id}`)}
        />
      </div>
    </div>
  );
}
