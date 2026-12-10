"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, Printer } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAttendanceSummaries,
  getStudents,
  getTeacherAssignments,
} from "@/services/collegeService";
import { downloadCsvFile, generateCsvContent } from "@/lib/utils/csv";
import type { AttendanceSummary } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";

interface EnrichedSummary extends AttendanceSummary {
  usn: string;
  studentName: string;
}

export default function TeacherAttendanceReportsPage() {
  const { user, collegeSettings } = useAuth();
  const uid = user?.uid ?? "";
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [onlyShortage, setOnlyShortage] = useState(false);

  const { data: assigned = [] } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });
  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries"],
    queryFn: () => getAttendanceSummaries(),
  });
  const { data: students = [] } = useQuery({
    queryKey: ["students"],
    queryFn: () => getStudents(),
  });

  const assignedKeys = new Set(assigned.map((a) => `${a.sectionId}_${a.subjectId}`));
  const studentMap = new Map(students.map((s) => [s.studentId, s]));

  const rows: EnrichedSummary[] = summaries
    .filter((s) => assignedKeys.has(`${s.sectionId}_${s.subjectId}`))
    .filter((s) => subjectFilter === "all" || s.subjectId === subjectFilter)
    .filter((s) => !onlyShortage || s.isShortage)
    .map((s) => {
      const stu = studentMap.get(s.studentId);
      return {
        ...s,
        usn: stu?.usn ?? s.studentId,
        studentName: stu?.displayName ?? "Student",
      };
    });

  const handleExport = () => {
    const csv = generateCsvContent(
      ["USN", "Student Name", "Subject Code", "Subject Name", "Attended", "Total", "Percentage", "Status"],
      rows.map((r) => [
        r.usn,
        r.studentName,
        r.subjectCode ?? r.subjectId,
        r.subjectName ?? "",
        r.attendedClasses,
        r.totalClasses,
        `${r.percentage}%`,
        r.isShortage ? "Shortage" : "Eligible",
      ])
    );
    downloadCsvFile("teacher-attendance-report.csv", csv);
  };

  const columns: ColumnDef<EnrichedSummary>[] = [
    { accessorKey: "usn", header: "USN" },
    { accessorKey: "studentName", header: "Student" },
    {
      accessorKey: "subjectCode",
      header: "Subject",
      cell: ({ row }) => `${row.original.subjectCode ?? row.original.subjectId}`,
    },
    {
      id: "counts",
      header: "Attended / Held",
      cell: ({ row }) => `${row.original.attendedClasses} / ${row.original.totalClasses}`,
    },
    {
      accessorKey: "percentage",
      header: "Percentage",
      cell: ({ row }) => <span className="font-semibold">{row.original.percentage}%</span>,
    },
    {
      accessorKey: "isShortage",
      header: "Standing",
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
        title="Attendance Reports"
        description="Subject-wise and student-wise attendance compliance reports for your assigned classes."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Reports" },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button size="sm" onClick={handleExport} disabled={rows.length === 0}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search student USN or name…"
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              aria-label="Filter by subject"
              className="w-48"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="all">All Assigned Subjects</option>
              {assigned.map((a) => (
                <option key={a.assignmentId} value={a.subjectId}>
                  {a.subjectCode} — {a.subjectName}
                </option>
              ))}
            </NativeSelect>
            <Button
              type="button"
              size="sm"
              variant={onlyShortage ? "destructive" : "outline"}
              onClick={() => setOnlyShortage((v) => !v)}
            >
              {onlyShortage ? "Showing Shortage Only" : "Filter Shortage Only"}
            </Button>
          </div>
        }
      />
    </div>
  );
}

