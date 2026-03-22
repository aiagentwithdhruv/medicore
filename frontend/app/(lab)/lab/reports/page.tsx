"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MedicalReport } from "@/types";
import { reportsService } from "@/services/reports";
import { LoadingPage } from "@/components/ui/loading";
import { EmptyState } from "@/components/ui/empty-state";
import { DataTable, Column } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";
import { formatDate, formatRelativeTime } from "@/lib/utils";

export default function LabReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    reportsService
      .list({ page, per_page: 20 })
      .then((res) => {
        setReports(res.data);
        setTotal(res.total);
      })
      .finally(() => setIsLoading(false));
  }, [page]);

  const columns: Column<MedicalReport>[] = [
    {
      key: "title",
      header: "Report",
      render: (r) => (
        <div>
          <p className="text-sm font-medium">{r.title}</p>
          <p className="text-xs text-text-muted capitalize">{r.report_type.replace("_", " ")}</p>
        </div>
      ),
    },
    {
      key: "patient",
      header: "Patient",
      render: (r) => (
        <span className="text-sm">{r.patient?.full_name ?? "—"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge
          variant={
            r.status === "reviewed" ? "success" :
            r.status === "analyzed" ? "primary" :
            r.status === "error" ? "error" : "muted"
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Uploaded",
      render: (r) => (
        <span className="text-xs text-text-muted">{formatRelativeTime(r.created_at)}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">All Reports</h1>
        <p className="text-sm text-text-muted mt-1">{total} reports total</p>
      </div>

      <DataTable
        data={reports}
        columns={columns}
        isLoading={isLoading}
        getRowKey={(r) => r.id}
        emptyTitle="No reports uploaded"
        emptyDescription="Upload a report to get started."
        page={page}
        totalPages={Math.ceil(total / 20)}
        onPageChange={setPage}
        onRowClick={(r) => router.push(`/doctor/reports/${r.id}`)}
      />
    </div>
  );
}
