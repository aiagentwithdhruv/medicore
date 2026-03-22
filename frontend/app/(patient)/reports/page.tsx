"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MedicalReport, ReportStatus } from "@/types";
import { reportsService } from "@/services/reports";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingPage } from "@/components/ui/loading";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Clock, CheckCircle, Loader } from "lucide-react";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<ReportStatus, { label: string; icon: React.ElementType; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "bg-gray-100 text-gray-700" },
  processing: { label: "Processing", icon: Loader, color: "bg-blue-100 text-blue-700" },
  analyzed: { label: "Analyzed", icon: CheckCircle, color: "bg-success-light text-success" },
  reviewed: { label: "Reviewed", icon: CheckCircle, color: "bg-purple-100 text-purple-700" },
  error: { label: "Error", icon: Clock, color: "bg-error-light text-error" },
};

export default function PatientReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    reportsService
      .getMyReports({ per_page: 50 })
      .then((res) => setReports(res.data))
      .catch(() => setError("Failed to load reports"))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingPage message="Loading your reports..." />;

  if (error) {
    return (
      <div className="rounded-lg bg-error-light border border-error px-4 py-3">
        <p className="text-sm text-error">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">My Reports</h1>
        <p className="text-sm text-text-muted mt-1">View your lab reports and AI analysis</p>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports yet"
          description="Your lab reports and medical documents will appear here once uploaded."
        />
      ) : (
        <div className="space-y-3">
          {reports.map((report) => {
            const statusConfig = STATUS_CONFIG[report.status];
            const StatusIcon = statusConfig.icon;
            return (
              <Card
                key={report.id}
                className="cursor-pointer hover:border-primary transition-colors"
                onClick={() => router.push(`/reports/${report.id}`)}
              >
                <CardContent className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-bg flex-shrink-0">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-text-primary truncate">
                        {report.title}
                      </p>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0",
                          statusConfig.color
                        )}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {statusConfig.label}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5 capitalize">
                      {report.report_type.replace("_", " ")}
                      {report.lab_name ? ` • ${report.lab_name}` : ""}
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                      Uploaded {formatRelativeTime(report.created_at)}
                      {report.report_date ? ` • Report date: ${formatDate(report.report_date)}` : ""}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
