"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MedicalReport } from "@/types";
import { reportsService } from "@/services/reports";
import { ReportAnalysisDisplay } from "@/components/reports/report-analysis";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LoadingPage } from "@/components/ui/loading";
import { ArrowLeft, FileText, CheckCircle, Download } from "lucide-react";
import { formatDateTime, formatFileSize } from "@/lib/utils";
import { ApiRequestError } from "@/lib/api";

export default function DoctorReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [report, setReport] = useState<MedicalReport | null>(null);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    reportsService
      .getDetail(id)
      .then((r) => {
        setReport(r);
        setDoctorNotes(r.doctor_notes ?? "");
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleReview = async () => {
    if (!report) return;
    setIsReviewing(true);
    setReviewError(null);
    try {
      const updated = await reportsService.review(report.id, { doctor_notes: doctorNotes });
      setReport(updated);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setReviewError(err.detail);
      } else {
        setReviewError("Review failed. Please try again.");
      }
    } finally {
      setIsReviewing(false);
    }
  };

  if (isLoading) return <LoadingPage />;
  if (!report) return <p className="text-sm text-error">Report not found.</p>;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <Button variant="tertiary" size="sm" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-primary" />
            <div>
              <CardTitle>{report.title}</CardTitle>
              <p className="text-xs text-text-muted capitalize mt-0.5">
                {report.report_type.replace("_", " ")}
                {report.patient ? ` — ${report.patient.full_name}` : ""}
              </p>
            </div>
          </div>
          <Badge variant={report.status === "reviewed" ? "success" : "muted"}>
            {report.status}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-2 gap-3 text-xs text-text-muted">
            <div>
              <p className="font-medium text-text-primary">Uploaded</p>
              <p>{formatDateTime(report.created_at)}</p>
            </div>
            <div>
              <p className="font-medium text-text-primary">File Size</p>
              <p>{formatFileSize(report.file_size)}</p>
            </div>
          </div>
          <a
            href={report.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            <Download className="h-4 w-4" />
            View Original Report
          </a>
        </CardContent>
      </Card>

      {report.analysis && (
        <ReportAnalysisDisplay analysis={report.analysis} showDoctorSummary={true} />
      )}

      {report.status !== "reviewed" && (
        <Card>
          <CardHeader>
            <CardTitle>Doctor Review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              label="Clinical Notes"
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              placeholder="Add your clinical observations and recommendations..."
              className="min-h-[120px]"
            />
            {reviewError && (
              <p className="text-sm text-error">{reviewError}</p>
            )}
            <Button
              onClick={handleReview}
              isLoading={isReviewing}
              disabled={!doctorNotes.trim()}
            >
              <CheckCircle className="h-4 w-4" />
              Mark as Reviewed
            </Button>
          </CardContent>
        </Card>
      )}

      {report.status === "reviewed" && report.doctor_notes && (
        <Card>
          <CardHeader>
            <CardTitle>Doctor Notes</CardTitle>
            {report.reviewed_by && (
              <p className="text-xs text-text-muted">Dr. {report.reviewed_by.full_name}</p>
            )}
          </CardHeader>
          <CardContent>
            <p className="text-sm text-text-muted">{report.doctor_notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
