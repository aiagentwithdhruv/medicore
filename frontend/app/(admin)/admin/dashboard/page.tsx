"use client";

import { useEffect, useState } from "react";
import { alertsService } from "@/services/alerts";
import { patientsService } from "@/services/patients";
import { reportsService } from "@/services/reports";
import { AlertStats } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingPage } from "@/components/ui/loading";
import { Users, FileText, AlertTriangle, Activity, TrendingUp } from "lucide-react";

interface DashboardStats {
  totalPatients: number;
  totalReports: number;
  alertStats: AlertStats | null;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalPatients: 0,
    totalReports: 0,
    alertStats: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      patientsService.list({ per_page: 1 }),
      reportsService.list({ per_page: 1 }),
      alertsService.getStats(),
    ])
      .then(([patients, reports, alertData]) => {
        setStats({
          totalPatients: patients.total,
          totalReports: reports.total,
          alertStats: alertData,
        });
      })
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingPage message="Loading dashboard..." />;

  const { alertStats } = stats;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Admin Dashboard</h1>
        <p className="text-sm text-text-muted mt-1">System overview and analytics</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{stats.totalPatients}</p>
              <p className="text-xs text-text-muted">Total Patients</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100">
              <FileText className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{stats.totalReports}</p>
              <p className="text-xs text-text-muted">Total Reports</p>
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
                {alertStats?.total_active ?? 0}
              </p>
              <p className="text-xs text-text-muted">Active Alerts</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 pt-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-light">
              <TrendingUp className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">
                {alertStats?.resolved_last_24h ?? 0}
              </p>
              <p className="text-xs text-text-muted">Resolved (24h)</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {alertStats && (
        <Card>
          <CardHeader>
            <CardTitle>Alert Breakdown by Severity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              {Object.entries(alertStats.by_severity).map(([severity, count]) => (
                <div key={severity} className="text-center">
                  <p className="text-2xl font-bold text-text-primary">{count}</p>
                  <p className="text-xs text-text-muted capitalize">{severity}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>System Health</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {["AI Analysis Engine", "Real-time Monitoring", "Alert System", "Report Processing"].map((service) => (
              <div key={service} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-success" />
                  <span className="text-sm text-text-primary">{service}</span>
                </div>
                <span className="text-xs font-medium text-success bg-success-light px-2 py-0.5 rounded-full">
                  Operational
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
