"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Users,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAssignments,
  getAttendanceSummaries,
  getClassSessions,
  getDepartments,
  getNotices,
  getTeacherAssignments,
  getTeacherByUid,
  getTimetables,
} from "@/services/collegeService";
import { getTodayDayCode, isCurrentTimeInRange } from "@/lib/utils/timetable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { DashboardSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function TeacherDashboardPage() {
  const { user, collegeSettings } = useAuth();
  const uid = user?.uid ?? "";

  const { data: teacher, isLoading } = useQuery({
    queryKey: ["teacher", uid],
    queryFn: () => getTeacherByUid(uid),
    enabled: Boolean(uid),
  });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: assigned = [] } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });
  const { data: timetables = [] } = useQuery({
    queryKey: ["timetables", "teacher", uid],
    queryFn: () => getTimetables({ teacherId: uid }),
    enabled: Boolean(uid),
  });
  const { data: sessions = [] } = useQuery({
    queryKey: ["classSessions", uid],
    queryFn: () => getClassSessions({ teacherUid: uid }),
    enabled: Boolean(uid),
  });
  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments", "teacher", uid],
    queryFn: () => getAssignments({ teacherUid: uid }),
    enabled: Boolean(uid),
  });
  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries"],
    queryFn: () => getAttendanceSummaries(),
  });
  const { data: notices = [] } = useQuery({ queryKey: ["notices"], queryFn: getNotices });

  if (isLoading) return <DashboardSkeleton />;

  const dept = departments.find((d) => d.departmentId === teacher?.departmentId);
  const assignedSubjectIds = new Set(assigned.map((a) => a.subjectId));
  const assignedSectionIds = new Set(assigned.map((a) => a.sectionId));

  const shortageStudents = summaries.filter(
    (s) =>
      s.isShortage &&
      assignedSubjectIds.has(s.subjectId) &&
      assignedSectionIds.has(s.sectionId)
  );

  const todayCode = getTodayDayCode();
  const todaysClasses = timetables
    .filter((t) => t.dayOfWeek === todayCode)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.displayName ?? "Faculty"}`}
        description={
          teacher
            ? `Employee ID: ${teacher.employeeId} · Department: ${dept?.name ?? teacher.departmentId}`
            : "Faculty Academic Portal"
        }
        actions={
          <Button asChild size="sm">
            <Link href="/teacher/attendance/mark">
              <ClipboardCheck className="h-4 w-4" />
              Mark Attendance
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Subjects"
          value={assignedSubjectIds.size}
          subtitle={`${assignedSectionIds.size} section(s)`}
          icon={BookOpen}
        />
        <StatCard
          title="Sessions Recorded"
          value={sessions.length}
          subtitle="Completed class sessions"
          icon={CalendarCheck}
          tone="success"
        />
        <StatCard
          title="Shortage Alerts"
          value={shortageStudents.length}
          subtitle={`Students below ${collegeSettings.attendanceThreshold}%`}
          icon={AlertTriangle}
          tone={shortageStudents.length > 0 ? "destructive" : "success"}
        />
        <StatCard
          title="Active Assignments"
          value={assignments.filter((a) => a.status === "active").length}
          subtitle="Issued to assigned classes"
          icon={ClipboardList}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Today&apos;s Teaching Schedule ({todayCode})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {todaysClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes scheduled for today.</p>
            ) : (
              todaysClasses.map((slot) => {
                const live = isCurrentTimeInRange(slot.startTime, slot.endTime);
                return (
                  <div
                    key={slot.slotId}
                    className={`flex items-center justify-between rounded-md border p-3 text-sm ${
                      live ? "border-primary bg-primary/5" : ""
                    }`}
                  >
                    <div>
                      <p className="font-semibold">
                        {slot.subjectCode} — {slot.subjectName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {slot.sectionName} · Room {slot.room}
                      </p>
                    </div>
                    <Badge variant={live ? "default" : "secondary"}>
                      {slot.startTime} – {slot.endTime}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Assigned Subjects & Sections
            </CardTitle>
            <CardDescription>Your authorized teaching scope</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {assigned.map((item) => (
              <div
                key={item.assignmentId}
                className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {item.subjectCode} — {item.subjectName}
                  </p>
                  <p className="text-xs text-muted-foreground">{item.sectionName}</p>
                </div>
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/teacher/classes/${item.sectionId}`}>Roster</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link
                      href={`/teacher/attendance/mark?sectionId=${item.sectionId}&subjectId=${item.subjectId}`}
                    >
                      Mark
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Students Below {collegeSettings.attendanceThreshold}%</CardTitle>
            <CardDescription>Requires mentor follow-up in your assigned subjects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {shortageStudents.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No students below threshold in your assigned classes.
              </p>
            ) : (
              shortageStudents.slice(0, 6).map((s) => (
                <div
                  key={s.summaryId}
                  className="flex items-center justify-between rounded-md border p-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium">{s.subjectCode} · Student {s.studentId}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.attendedClasses} / {s.totalClasses} classes
                    </p>
                  </div>
                  <Badge variant="destructive">{s.percentage}%</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Institutional Notices</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {notices.slice(0, 4).map((n) => (
              <div key={n.noticeId} className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{n.category}</Badge>
                  <span className="text-xs text-muted-foreground">{n.publishedAt.slice(0, 10)}</span>
                </div>
                <p className="mt-1 text-sm font-medium">{n.title}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

