"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MedicalReport, ReportStatus } from "@/types";
import { reportsService } from "@/services/reports";
import { AlertList } from "@/components/alerts/alert-list";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LoadingPage } from "@/components/ui/loading";
import { AlertTriangle, FileText, Users, Sparkles } from "lucide-react";
import { useAlerts } from "@/hooks/useAlerts";
import { AlertSeverity, AlertStatus } from "@/types";
import { patientsService } from "@/services/patients";
import { formatRelativeTime } from "@/lib/utils";

export default function DoctorDashboardPage() {
  const router = useRouter();
  const [pendingReports, setPendingReports] = useState<MedicalReport[]>([]);
  const [patientCount, setPatientCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const { alerts: criticalAlerts, acknowledge, resolve } = useAlerts({
    severity: AlertSeverity.Critical,
    status: AlertStatus.Active,
  });

  useEffect(() => {
    Promise.all([
      reportsService.list({ status: ReportStatus.Analyzed, per_page: 10 }),
      patientsService.list({ per_page: 1 }),
    ])
      .then(([reports, patients]) => {
        setPendingReports(reports.data);
        setPatientCount(patients.total);
      })
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingPage message="Loading dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{patientCount}</p>
              <p className="text-xs text-text-muted">My Patients</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-error-light">
              <AlertTriangle className="h-5 w-5 text-error" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{criticalAlerts.length}</p>
              <p className="text-xs text-text-muted">Critical Alerts</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning-light">
              <FileText className="h-5 w-5 text-warning-dark" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{pendingReports.length}</p>
              <p className="text-xs text-text-muted">Pending Reviews</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {criticalAlerts.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-text-primary mb-3">Critical Alerts</h2>
          <AlertList
            alerts={criticalAlerts.slice(0, 5)}
            onAcknowledge={acknowledge}
            onResolve={resolve}
          />
        </div>
      )}

      {pendingReports.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-text-primary mb-3">Reports Awaiting Review</h2>
          <div className="bg-surface border border-border rounded-lg overflow-hidden">
            {pendingReports.map((report) => (
              <div
                key={report.id}
                className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0 cursor-pointer hover:bg-bg transition-colors"
                onClick={() => router.push(`/doctor/reports/${report.id}`)}
              >
                <Sparkles className="h-4 w-4 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{report.title}</p>
                  <p className="text-xs text-text-muted">
                    {report.patient?.full_name} &bull; {formatRelativeTime(report.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
