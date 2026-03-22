"use client";

import { useEffect, useState } from "react";
import { Department } from "@/types";
import { api } from "@/lib/api";
import { DataTable, Column } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, Plus } from "lucide-react";
import { PaginatedResponse } from "@/types";

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .get<PaginatedResponse<Department>>("/api/v1/admin/departments")
      .then((res) => {
        setDepartments(res.data);
        setTotal(res.total);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const columns: Column<Department>[] = [
    {
      key: "name",
      header: "Department",
      render: (d) => (
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-text-muted" />
          <div>
            <p className="text-sm font-medium">{d.name}</p>
            <p className="text-xs text-text-muted font-mono">{d.code}</p>
          </div>
        </div>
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
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Departments</h1>
          <p className="text-sm text-text-muted mt-1">{total} departments</p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Add Department
        </Button>
      </div>

      <DataTable
        data={departments}
        columns={columns}
        isLoading={isLoading}
        getRowKey={(d) => d.id}
        emptyTitle="No departments configured"
        emptyDescription="Add departments to organize your medical staff and patients."
      />
    </div>
  );
}
