"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { getDepartments, getTeachers } from "@/services/collegeService";
import type { TeacherRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AdminTeachersPage() {
  const { data: teachers = [] } = useQuery({ queryKey: ["teachers"], queryFn: getTeachers });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });

  const columns: ColumnDef<TeacherRecord>[] = [
    { accessorKey: "employeeId", header: "Employee ID" },
    { accessorKey: "displayName", header: "Faculty Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "departmentId",
      header: "Department",
      cell: ({ row }) =>
        departments.find((d) => d.departmentId === row.original.departmentId)?.code ??
        row.original.departmentId,
    },
    {
      id: "subjects",
      header: "Assigned Subjects",
      cell: ({ row }) => `${row.original.assignedSubjectIds.length} subject(s)`,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "active" ? "success" : "secondary"}>
          {row.original.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Directory"
        description="Manage faculty profiles and jump to subject/section assignments."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Teachers" },
        ]}
        actions={
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/teacher-assignments">Assign Classes</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/users">Add Teacher</Link>
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={teachers}
        searchPlaceholder="Search by Employee ID or faculty name…"
      />
    </div>
  );
}

