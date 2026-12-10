"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Megaphone,
  PartyPopper,
  Clock,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAssignments,
  getAttendanceSummaries,
  getCourses,
  getDepartments,
  getEvents,
  getExaminations,
  getFees,
  getNotices,
  getNotifications,
  getSections,
  getSemesters,
  getStudentByUid,
  getSubmissions,
  getTimetables,
} from "@/services/collegeService";
import { calculateOverallAttendance } from "@/lib/utils/attendance";
import { getTodayDayCode, isCurrentTimeInRange } from "@/lib/utils/timetable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { DashboardSkeleton } from "@/components/common/LoadingSkeleton";
import { AttendanceProgress } from "@/components/attendance/AttendanceProgress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function StudentDashboardPage() {
  const { user, collegeSettings } = useAuth();
  const uid = user?.uid ?? "";

  const { data: student, isLoading: loadingStudent } = useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });

  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries", uid],
    queryFn: () => getAttendanceSummaries({ studentUid: uid }),
    enabled: Boolean(uid),
  });

  const { data: timetables = [] } = useQuery({
    queryKey: ["timetables", student?.sectionId],
    queryFn: () => getTimetables({ sectionId: student!.sectionId }),
    enabled: Boolean(student?.sectionId),
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments", student?.sectionId],
    queryFn: () => getAssignments({ sectionId: student!.sectionId }),
    enabled: Boolean(student?.sectionId),
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ["submissions", uid],
    queryFn: () => getSubmissions({ studentUid: uid }),
    enabled: Boolean(uid),
  });

  const { data: exams = [] } = useQuery({
    queryKey: ["examinations", student?.semesterId],
    queryFn: () => getExaminations(student!.semesterId),
    enabled: Boolean(student?.semesterId),
  });

  const { data: fees = [] } = useQuery({
    queryKey: ["fees", uid],
    queryFn: () => getFees(uid),
    enabled: Boolean(uid),
  });

  const { data: notices = [] } = useQuery({
    queryKey: ["notices"],
    queryFn: getNotices,
  });

  const { data: events = [] } = useQuery({
    queryKey: ["events"],
    queryFn: getEvents,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", uid],
    queryFn: () => getNotifications(uid),
    enabled: Boolean(uid),
  });

  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });

  if (loadingStudent) {
    return <DashboardSkeleton />;
  }

  const threshold = collegeSettings.attendanceThreshold;
  const overall = calculateOverallAttendance(summaries, threshold);
  const shortageSubjects = summaries.filter((s) => s.isShortage);

  const submittedIds = new Set(submissions.map((s) => s.assignmentId));
  const pendingAssignments = assignments.filter(
    (a) => a.status === "active" && !submittedIds.has(a.assignmentId)
  );
  const upcomingExams = exams.filter((e) => e.status !== "cancelled");

  const totalBalance = fees.reduce((sum, f) => sum + f.balanceAmount, 0);
  const nextDueFee = fees.find((f) => f.balanceAmount > 0);

  const todayCode = getTodayDayCode();
  const todaysClasses = timetables
    .filter((t) => t.dayOfWeek === todayCode)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const deptName = departments.find((d) => d.departmentId === student?.departmentId)?.code ?? "";
  const courseName = courses.find((c) => c.courseId === student?.courseId)?.name ?? "";
  const semLabel = semesters.find((s) => s.semesterId === student?.semesterId)?.label ?? "";
  const secName = sections.find((s) => s.sectionId === student?.sectionId)?.name ?? "";

  const chartData = summaries.map((s) => ({
    code: s.subjectCode ?? s.subjectId,
    percentage: s.percentage,
    isShortage: s.isShortage,
  }));

  const unreadNotifs = notifications.filter((n) => !n.isRead).slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.displayName ?? "Student"}`}
        description={
          student
            ? `USN: ${student.usn} · ${courseName} (${deptName}) · ${semLabel} · ${secName}`
            : "Student Academic Portal"
        }
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/student/attendance">View Attendance Details</Link>
          </Button>
        }
      />

      {overall.isShortage || shortageSubjects.length > 0 ? (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-semibold text-destructive">
                Attendance Shortage Alert (Minimum {threshold}% Required)
              </p>
              <p className="text-xs text-muted-foreground">
                {shortageSubjects.length} subject(s) are currently below {threshold}%:{" "}
                {shortageSubjects.map((s) => `${s.subjectCode ?? s.subjectId} (${s.percentage}%)`).join(", ")}.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="destructive">
            <Link href="/student/attendance">Check Recovery Plan</Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Overall Attendance"
          value={overall.total > 0 ? `${overall.percentage}%` : "No Data"}
          subtitle={`${overall.attended} / ${overall.total} sessions attended`}
          icon={CalendarCheck}
          tone={overall.total === 0 ? "default" : overall.isShortage ? "destructive" : "success"}
        />
        <StatCard
          title="Pending Assignments"
          value={pendingAssignments.length}
          subtitle={`${assignments.length} total active`}
          icon={ClipboardList}
          tone={pendingAssignments.length > 0 ? "warning" : "success"}
        />
        <StatCard
          title="Upcoming Exams"
          value={upcomingExams.length}
          subtitle={upcomingExams[0] ? `Next: ${upcomingExams[0].examDate}` : "None scheduled"}
          icon={FileSpreadsheet}
        />
        <StatCard
          title="Fee Balance"
          value={`₹${totalBalance.toLocaleString("en-IN")}`}
          subtitle={nextDueFee ? `Due ${nextDueFee.dueDate}` : "All dues cleared"}
          icon={CreditCard}
          tone={totalBalance > 0 ? "warning" : "success"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Subject-Wise Attendance</CardTitle>
            <CardDescription>
              Minimum institutional attendance requirement is {threshold}%
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {summaries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attendance sessions recorded yet.</p>
            ) : (
              summaries.map((sub) => (
                <Link
                  key={sub.summaryId}
                  href={`/student/attendance/${sub.subjectId}`}
                  className="block rounded-md border p-3 transition-colors hover:bg-muted/40"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {sub.subjectCode} — {sub.subjectName}
                    </span>
                  </div>
                  <AttendanceProgress
                    attended={sub.attendedClasses}
                    total={sub.totalClasses}
                    threshold={threshold}
                  />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance Overview Chart</CardTitle>
            <CardDescription>Subject percentages relative to {threshold}% threshold</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Chart will populate once attendance sessions are recorded.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => [`${v}%`, "Attendance"]} />
                  <ReferenceLine y={threshold} stroke="#d97706" strokeDasharray="4 4" />
                  <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.isShortage ? "hsl(var(--destructive))" : "hsl(var(--success))"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Today&apos;s Timetable ({todayCode})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {todaysClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes scheduled for today.</p>
            ) : (
              todaysClasses.map((slot) => {
                const isNow = isCurrentTimeInRange(slot.startTime, slot.endTime);
                return (
                  <div
                    key={slot.slotId}
                    className={`rounded-md border p-3 text-sm ${
                      isNow ? "border-primary bg-primary/5" : ""
                    } ${slot.status === "cancelled" ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {slot.subjectCode} · {slot.subjectName}
                      </span>
                      {slot.status === "cancelled" ? (
                        <Badge variant="destructive">Cancelled</Badge>
                      ) : isNow ? (
                        <Badge>Live Now</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {slot.startTime} – {slot.endTime} · Room {slot.room} · {slot.teacherName}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-primary" />
              Latest Notices & Events
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notices.slice(0, 3).map((n) => (
              <div key={n.noticeId} className="rounded-md border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{n.category}</Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {n.publishedAt.slice(0, 10)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium">{n.title}</p>
              </div>
            ))}
            {events.slice(0, 1).map((ev) => (
              <div key={ev.eventId} className="rounded-md border border-primary/25 bg-accent/30 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <PartyPopper className="h-3.5 w-3.5" />
                  Upcoming Event
                </div>
                <p className="mt-1 text-sm font-medium">{ev.title}</p>
                <p className="text-xs text-muted-foreground">{ev.venue}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Unread Alerts</CardTitle>
            <CardDescription>Actionable portal notifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {unreadNotifs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No unread notifications.</p>
            ) : (
              unreadNotifs.map((n) => (
                <Link
                  key={n.notificationId}
                  href={n.targetRoute || "/student/notifications"}
                  className="block rounded-md border p-3 hover:bg-muted/40"
                >
                  <p className="text-xs font-semibold">{n.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

