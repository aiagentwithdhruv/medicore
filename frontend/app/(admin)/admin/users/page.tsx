"use client";

import { useEffect, useState } from "react";
import { User, UserRole } from "@/types";
import { api } from "@/lib/api";
import { DataTable, Column } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ROLE_BADGE_COLORS, ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";
import { PaginatedResponse } from "@/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setIsLoading(true);
    api
      .get<PaginatedResponse<User>>("/api/v1/admin/users", {
        page,
        per_page: 20,
        search: search || undefined,
      })
      .then((res) => {
        setUsers(res.data);
        setTotal(res.total);
      })
      .finally(() => setIsLoading(false));
  }, [page, search]);

  const columns: Column<User>[] = [
    {
      key: "full_name",
      header: "Name",
      render: (u) => (
        <div>
          <p className="text-sm font-medium">{u.full_name}</p>
          <p className="text-xs text-text-muted">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => (
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
            ROLE_BADGE_COLORS[u.role as UserRole]
          )}
        >
          {ROLE_LABELS[u.role as UserRole]}
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (u) => (
        <Badge variant={u.is_active ? "success" : "muted"}>
          {u.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Joined",
      render: (u) => (
        <span className="text-xs text-text-muted">{formatDate(u.created_at)}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Users</h1>
          <p className="text-sm text-text-muted mt-1">{total} registered users</p>
        </div>
      </div>

      <div className="mb-4">
        <Input
          placeholder="Search users..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <DataTable
        data={users}
        columns={columns}
        isLoading={isLoading}
        getRowKey={(u) => u.id}
        emptyTitle="No users found"
        page={page}
        totalPages={Math.ceil(total / 20)}
        onPageChange={setPage}
      />
    </div>
  );
}
