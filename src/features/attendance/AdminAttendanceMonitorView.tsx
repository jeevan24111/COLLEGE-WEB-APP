"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/features/auth/AuthContext";
import { getAttendanceSummaries } from "@/services/attendance/attendanceService";
import { getStudents } from "@/services/users/userService";
import type { AttendanceSummary } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";

interface AdminAttendanceRow extends AttendanceSummary {
  usn: string;
  studentName: string;
}

export function AdminAttendanceMonitorView() {
  const { collegeSettings } = useAuth();
  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries"],
    queryFn: () => getAttendanceSummaries(),
  });
  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => getStudents() });
  const studentMap = new Map(students.map((s) => [s.studentId, s]));

  const rows: AdminAttendanceRow[] = summaries.map((s) => {
    const stu = studentMap.get(s.studentId);
    return {
      ...s,
      usn: stu?.usn ?? s.studentId,
      studentName: stu?.displayName ?? "Student",
    };
  });

  const columns: ColumnDef<AdminAttendanceRow>[] = [
    { accessorKey: "usn", header: "USN" },
    { accessorKey: "studentName", header: "Student" },
    { accessorKey: "subjectCode", header: "Subject" },
    {
      id: "counts",
      header: "Attended / Held",
      cell: ({ row }) => `${row.original.attendedClasses} / ${row.original.totalClasses}`,
    },
    {
      accessorKey: "percentage",
      header: "Percentage",
      cell: ({ row }) => `${row.original.percentage}%`,
    },
    {
      accessorKey: "isShortage",
      header: "Compliance",
      cell: ({ row }) =>
        row.original.isShortage ? (
          <Badge variant="destructive">Below {collegeSettings.attendanceThreshold}%</Badge>
        ) : (
          <Badge variant="success">Eligible</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institution Attendance Monitor"
        description={`Monitoring attendance compliance against the configured ${collegeSettings.attendanceThreshold}% threshold.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Attendance" },
        ]}
      />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search by USN, student name, or subject…"
      />
    </div>
  );
}
