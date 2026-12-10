"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { getAttendanceSummaries } from "@/services/attendance/attendanceService";
import {
  calculateAdditionalClassesNeeded,
  calculateOverallAttendance,
} from "@/lib/utils/attendance";
import { PageHeader } from "@/components/common/PageHeader";
import { AttendanceProgress } from "@/components/attendance/AttendanceProgress";
import { EmptyState } from "@/components/common/EmptyState";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function StudentAttendanceView() {
  const { user, collegeSettings } = useAuth();
  const uid = user?.uid ?? "";
  const threshold = collegeSettings.attendanceThreshold;

  const { data: summaries = [], isLoading } = useQuery({
    queryKey: ["attendanceSummaries", uid],
    queryFn: () => getAttendanceSummaries({ studentUid: uid }),
    enabled: Boolean(uid),
  });

  const overall = calculateOverallAttendance(summaries, threshold);
  const overallRecovery = calculateAdditionalClassesNeeded(
    overall.attended,
    overall.total,
    threshold
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        description={`Overall aggregation: total sessions attended divided by total sessions held across subjects. Minimum threshold: ${threshold}%.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Attendance" },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Overall Attendance Summary</CardTitle>
          <CardDescription>
            {overall.attended} attended · {overall.absent} absent · {overall.total} total sessions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <AttendanceProgress
            attended={overall.attended}
            total={overall.total}
            threshold={threshold}
          />
          {!overallRecovery.noData && !overallRecovery.alreadyAchieved && !overallRecovery.isImpossible ? (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <div>
                <p className="font-semibold text-destructive">
                  Attend {overallRecovery.classesNeeded} consecutive class(es) to reach {threshold}% overall.
                </p>
                <p className="text-muted-foreground">{overallRecovery.assumptionNote}</p>
              </div>
            </div>
          ) : overallRecovery.alreadyAchieved ? (
            <div className="flex items-center gap-2 text-xs font-medium text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span>Your overall attendance meets the {threshold}% eligibility policy.</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : summaries.length === 0 ? (
        <EmptyState
          title="No subject attendance data"
          description="Subject-wise attendance summaries will appear here once your teachers mark class sessions."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {summaries.map((sub) => {
            const recovery = calculateAdditionalClassesNeeded(
              sub.attendedClasses,
              sub.totalClasses,
              threshold
            );
            return (
              <Card key={sub.summaryId} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {sub.subjectCode} — {sub.subjectName}
                  </CardTitle>
                  <CardDescription>
                    Attended {sub.attendedClasses} · Absent {sub.totalClasses - sub.attendedClasses} · Held {sub.totalClasses}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <AttendanceProgress
                    attended={sub.attendedClasses}
                    total={sub.totalClasses}
                    threshold={threshold}
                  />
                  {!recovery.noData && !recovery.alreadyAchieved && !recovery.isImpossible ? (
                    <p className="text-xs text-destructive">
                      Need <strong>{recovery.classesNeeded}</strong> consecutive class(es) to reach {threshold}%.{" "}
                      <span className="text-muted-foreground">({recovery.assumptionNote})</span>
                    </p>
                  ) : null}
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/student/attendance/${sub.subjectId}`}>
                      View Date-Wise History
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
