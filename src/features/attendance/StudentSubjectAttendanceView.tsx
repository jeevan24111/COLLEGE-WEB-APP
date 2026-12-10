"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getAttendanceRecords, getAttendanceSummaries } from "@/services/attendance/attendanceService";
import { calculateAdditionalClassesNeeded } from "@/lib/utils/attendance";
import type { AttendanceRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { AttendanceProgress } from "@/components/attendance/AttendanceProgress";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function StudentSubjectAttendanceView() {
  const params = useParams<{ subjectId: string }>();
  const subjectId = params.subjectId;
  const { user, collegeSettings } = useAuth();
  const uid = user?.uid ?? "";
  const threshold = collegeSettings.attendanceThreshold;

  const { subjects } = useAcademicReferences();
  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries", uid, subjectId],
    queryFn: () => getAttendanceSummaries({ studentUid: uid, subjectId }),
    enabled: Boolean(uid && subjectId),
  });
  const { data: records = [] } = useQuery({
    queryKey: ["attendanceRecords", uid, subjectId],
    queryFn: () => getAttendanceRecords({ studentUid: uid, subjectId }),
    enabled: Boolean(uid && subjectId),
  });

  const subject = subjects.find((s) => s.subjectId === subjectId);
  const summary = summaries[0];
  const recovery = calculateAdditionalClassesNeeded(
    summary?.attendedClasses ?? 0,
    summary?.totalClasses ?? 0,
    threshold
  );

  const columns: ColumnDef<AttendanceRecord>[] = [
    { accessorKey: "date", header: "Date" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) =>
        row.original.status === "present" ? (
          <Badge variant="success">Present</Badge>
        ) : (
          <Badge variant="destructive">Absent</Badge>
        ),
    },
    {
      accessorKey: "correctionReason",
      header: "Notes / Corrections",
      cell: ({ row }) =>
        row.original.correctionReason ? (
          <span className="text-xs text-muted-foreground">
            Corrected: {row.original.correctionReason}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={subject ? `${subject.subjectCode} — ${subject.subjectName}` : "Subject Attendance"}
        description="Date-wise attendance records and shortage recovery calculation"
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Attendance", href: "/student/attendance" },
          { label: subject?.subjectCode ?? subjectId },
        ]}
      />

      {summary ? (
        <Card>
          <CardHeader>
            <CardTitle>Subject Attendance Standing</CardTitle>
            <CardDescription>
              Attended {summary.attendedClasses} of {summary.totalClasses} held classes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <AttendanceProgress
              attended={summary.attendedClasses}
              total={summary.totalClasses}
              threshold={threshold}
            />
            {!recovery.noData && !recovery.alreadyAchieved && !recovery.isImpossible ? (
              <p className="text-sm text-destructive">
                You need <strong>{recovery.classesNeeded}</strong> consecutive attended class(es) to reach {threshold}%.{" "}
                <span className="text-xs text-muted-foreground">{recovery.assumptionNote}</span>
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <DataTable
        columns={columns}
        data={records}
        searchPlaceholder="Filter by date or status…"
        emptyTitle="No session logs recorded"
        emptyDescription="Individual session attendance logs for this subject will appear here once sessions are recorded."
      />
    </div>
  );
}
