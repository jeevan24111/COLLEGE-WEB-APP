"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Printer } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getResults } from "@/services/examinations/examinationService";
import type { ResultRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function StudentResultsView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const { semesters } = useAcademicReferences();

  const { data: results = [], isLoading } = useQuery({
    queryKey: ["results", uid],
    queryFn: () => getResults({ studentUid: uid, publishedOnly: true }),
    enabled: Boolean(uid),
  });

  const columns: ColumnDef<ResultRecord>[] = [
    {
      accessorKey: "semesterId",
      header: "Semester",
      cell: ({ row }) =>
        semesters.find((s) => s.semesterId === row.original.semesterId)?.label ?? row.original.semesterId,
    },
    {
      accessorKey: "subjectName",
      header: "Subject",
      cell: ({ row }) => `${row.original.subjectCode ?? ""} — ${row.original.subjectName ?? row.original.subjectId}`,
    },
    {
      id: "marks",
      header: "Marks",
      cell: ({ row }) => `${row.original.marksObtained} / ${row.original.maxMarks}`,
    },
    { accessorKey: "grade", header: "Grade" },
    {
      accessorKey: "resultStatus",
      header: "Result",
      cell: ({ row }) => (
        <Badge variant={row.original.resultStatus === "pass" ? "success" : "destructive"}>
          {row.original.resultStatus.toUpperCase()}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Published Results"
        description="Official academic results released by the college examination cell."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Results" },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Grade Sheet
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : (
        <DataTable
          columns={columns}
          data={results}
          searchPlaceholder="Search subject or semester…"
          emptyTitle="No published results yet"
          emptyDescription="Only results officially published by an authorized administrator appear here."
        />
      )}
    </div>
  );
}
