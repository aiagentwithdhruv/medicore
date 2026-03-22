"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MedicalReport } from "@/types";
import { reportsService } from "@/services/reports";
import { ReportAnalysisDisplay } from "@/components/reports/report-analysis";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingPage } from "@/components/ui/loading";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, Download, Sparkles } from "lucide-react";
import { formatDate, formatDateTime, formatFileSize } from "@/lib/utils";

export default function PatientReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [report, setReport] = useState<MedicalReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    reportsService
      .getDetail(id)
      .then(setReport)
      .catch(() => setError("Failed to load report"))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleRequestAnalysis = async () => {
    if (!report) return;
    setIsAnalyzing(true);
    try {
      const updated = await reportsService.analyze(report.id);
      setReport(updated);
    } catch {
      setError("Analysis request failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isLoading) return <LoadingPage message="Loading report..." />;

  if (error || !report) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="rounded-lg bg-error-light border border-error px-4 py-3">
          <p className="text-sm text-error">{error ?? "Report not found"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="tertiary" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-bg">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>{report.title}</CardTitle>
              <p className="text-xs text-text-muted capitalize mt-0.5">
                {report.report_type.replace("_", " ")}
                {report.lab_name ? ` • ${report.lab_name}` : ""}
              </p>
            </div>
          </div>
          <Badge
            variant={
              report.status === "analyzed" || report.status === "reviewed"
                ? "success"
                : report.status === "error"
                ? "error"
                : "muted"
            }
          >
            {report.status}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-2 gap-3 text-xs text-text-muted">
            <div>
              <p className="font-medium text-text-primary">Uploaded</p>
              <p>{formatDateTime(report.created_at)}</p>
            </div>
            {report.report_date && (
              <div>
                <p className="font-medium text-text-primary">Report Date</p>
                <p>{formatDate(report.report_date)}</p>
              </div>
            )}
            <div>
              <p className="font-medium text-text-primary">File</p>
              <p>{report.file_name} ({formatFileSize(report.file_size)})</p>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <a
              href={report.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Download className="h-4 w-4" />
              View Original Report
            </a>
          </div>
        </CardContent>
      </Card>

      {report.analysis ? (
        <ReportAnalysisDisplay analysis={report.analysis} showDoctorSummary={false} />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="rounded-full bg-bg border border-border p-4">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <div>
              <p className="text-base font-semibold text-text-primary">AI Analysis Pending</p>
              <p className="text-sm text-text-muted mt-1">
                {report.status === "processing"
                  ? "Analysis is in progress. Please check back shortly."
                  : "Request AI analysis to get insights about your report."}
              </p>
            </div>
            {report.status === "pending" && (
              <Button onClick={handleRequestAnalysis} isLoading={isAnalyzing}>
                <Sparkles className="h-4 w-4" />
                Request AI Analysis
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
