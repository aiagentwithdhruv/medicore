"use client";

import { useEffect, useState } from "react";
import { KnowledgeDocument } from "@/types";
import { api } from "@/lib/api";
import { DataTable, Column } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Plus } from "lucide-react";
import { formatDate, truncate } from "@/lib/utils";
import { PaginatedResponse } from "@/types";

export default function AdminKnowledgePage() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .get<PaginatedResponse<KnowledgeDocument>>("/api/v1/knowledge", { page, per_page: 20 })
      .then((res) => {
        setDocuments(res.data);
        setTotal(res.total);
      })
      .finally(() => setIsLoading(false));
  }, [page]);

  const columns: Column<KnowledgeDocument>[] = [
    {
      key: "title",
      header: "Document",
      render: (d) => (
        <div>
          <p className="text-sm font-medium">{d.title}</p>
          <p className="text-xs text-text-muted">{truncate(d.content, 80)}</p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (d) => (
        <Badge variant="primary">{d.category}</Badge>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (d) => (
        <Badge variant={d.is_active ? "success" : "muted"}>
          {d.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Added",
      render: (d) => (
        <span className="text-xs text-text-muted">{formatDate(d.created_at)}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Knowledge Base</h1>
          <p className="text-sm text-text-muted mt-1">{total} documents</p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Add Document
        </Button>
      </div>

      <DataTable
        data={documents}
        columns={columns}
        isLoading={isLoading}
        getRowKey={(d) => d.id}
        emptyTitle="No knowledge documents"
        emptyDescription="Add medical knowledge documents to improve AI analysis accuracy."
        page={page}
        totalPages={Math.ceil(total / 20)}
        onPageChange={setPage}
      />
    </div>
  );
}
