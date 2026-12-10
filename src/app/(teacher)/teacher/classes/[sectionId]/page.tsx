"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/features/auth/AuthContext";
import { getStudents, getTeacherAssignments } from "@/services/collegeService";
import type { StudentRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState } from "@/components/common/ErrorState";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";

export default function TeacherSectionRosterPage() {
  const params = useParams<{ sectionId: string }>();
  const sectionId = params.sectionId;
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: assigned = [], isLoading: loadingAssigned } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });

  const isAuthorizedSection = assigned.some((a) => a.sectionId === sectionId);
  const sectionName = assigned.find((a) => a.sectionId === sectionId)?.sectionName ?? sectionId;

  const { data: students = [] } = useQuery({
    queryKey: ["students", sectionId],
    queryFn: () => getStudents({ sectionId }),
    enabled: isAuthorizedSection,
  });

  if (!loadingAssigned && !isAuthorizedSection) {
    return (
      <ErrorState
        title="Unauthorized Section Access"
        message="You are not assigned to teach any subject in this section."
      />
    );
  }

  const columns: ColumnDef<StudentRecord>[] = [
    { accessorKey: "usn", header: "USN" },
    { accessorKey: "displayName", header: "Student Name" },
    { accessorKey: "email", header: "Email" },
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
        title={sectionName}
        description="Eligible student roster for your assigned class section."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "My Classes", href: "/teacher/classes" },
          { label: sectionName },
        ]}
      />
      <DataTable
        columns={columns}
        data={students}
        searchPlaceholder="Search by USN or student name…"
        emptyTitle="No students enrolled"
        emptyDescription="No active student records found in this section."
      />
    </div>
  );
}

