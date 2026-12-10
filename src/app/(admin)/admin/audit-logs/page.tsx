"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { getAuditLogs } from "@/services/collegeService";
import type { AuditLog } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";

export default function AdminAuditLogsPage() {
  const { data: logs = [] } = useQuery({ queryKey: ["auditLogs"], queryFn: getAuditLogs });

  const columns: ColumnDef<AuditLog>[] = [
    {
      accessorKey: "createdAt",
      header: "Timestamp",
      cell: ({ row }) => row.original.createdAt.replace("T", " ").slice(0, 19),
    },
    { accessorKey: "actorEmail", header: "Actor" },
    {
      accessorKey: "actorRole",
      header: "Role",
      cell: ({ row }) => <Badge variant="outline">{row.original.actorRole}</Badge>,
    },
    {
      accessorKey: "action",
      header: "Action",
      cell: ({ row }) => <Badge>{row.original.action}</Badge>,
    },
    {
      id: "target",
      header: "Resource",
      cell: ({ row }) => `${row.original.resourceType}/${row.original.resourceId}`,
    },
    {
      accessorKey: "reason",
      header: "Reason / Summary",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.reason || JSON.stringify(row.original.afterSummary ?? {})}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Immutable audit history for user provisioning, attendance corrections, fee entries, and configuration changes."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Audit Logs" },
        ]}
      />
      <DataTable
        columns={columns}
        data={logs}
        searchPlaceholder="Search by actor, action, or resource…"
      />
    </div>
  );
}

