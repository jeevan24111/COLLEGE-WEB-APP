"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { getAssignments, getSubmissions } from "@/services/assignments/assignmentService";
import type { Assignment } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";

export function AdminAssignmentsView() {
  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments"],
    queryFn: () => getAssignments(),
  });
  const { data: submissions = [] } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => getSubmissions(),
  });

  const columns: ColumnDef<Assignment>[] = [
    { accessorKey: "subjectCode", header: "Subject" },
    { accessorKey: "title", header: "Title" },
    { accessorKey: "teacherName", header: "Faculty" },
    { accessorKey: "sectionName", header: "Section" },
    { accessorKey: "dueDate", header: "Due Date" },
    {
      id: "submissions",
      header: "Submissions",
      cell: ({ row }) =>
        submissions.filter((s) => s.assignmentId === row.original.assignmentId).length,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <Badge variant="success">{row.original.status}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments Overview"
        description="Institution-wide view of coursework issued by faculty members."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Assignments" },
        ]}
      />
      <DataTable
        columns={columns}
        data={assignments}
        searchPlaceholder="Search assignments by subject, faculty, or title…"
      />
    </div>
  );
}
