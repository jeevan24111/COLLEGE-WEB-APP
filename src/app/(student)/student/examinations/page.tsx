"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/features/auth/AuthContext";
import { getExaminations, getStudentByUid } from "@/services/collegeService";
import type { Examination } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Badge } from "@/components/ui/badge";

export default function StudentExaminationsPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: student } = useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });

  const { data: exams = [], isLoading } = useQuery({
    queryKey: ["examinations", student?.semesterId],
    queryFn: () => getExaminations(student?.semesterId),
    enabled: Boolean(student?.semesterId),
  });

  const columns: ColumnDef<Examination>[] = [
    { accessorKey: "title", header: "Examination" },
    {
      accessorKey: "subjectName",
      header: "Subject",
      cell: ({ row }) => `${row.original.subjectCode ?? ""} ${row.original.subjectName ?? ""}`,
    },
    { accessorKey: "examDate", header: "Date" },
    {
      id: "time",
      header: "Time",
      cell: ({ row }) => `${row.original.startTime} – ${row.original.endTime}`,
    },
    { accessorKey: "venue", header: "Venue" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "cancelled"
              ? "destructive"
              : row.original.status === "completed"
              ? "secondary"
              : "default"
          }
        >
          {row.original.status}
        </Badge>
      ),
    },
    {
      accessorKey: "instructions",
      header: "Instructions",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">{row.original.instructions || "—"}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination Schedule"
        description="Upcoming internal assessments, practicals, and semester examination dates."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Examinations" },
        ]}
      />

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : (
        <DataTable
          columns={columns}
          data={exams}
          searchPlaceholder="Search exams by subject or venue…"
          emptyTitle="No examinations scheduled"
          emptyDescription="Upcoming examination schedules will appear here once published by administration."
        />
      )}
    </div>
  );
}

