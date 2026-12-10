"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getAttendanceSummaries } from "@/services/attendance/attendanceService";
import { getExaminations } from "@/services/examinations/examinationService";
import { getFees } from "@/services/fees/feeService";
import { getNotices } from "@/services/notices/noticeService";
import { getAuditLogs } from "@/services/reports/auditService";
import { getStudents, getTeachers } from "@/services/users/userService";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { DashboardSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AdminDashboardView() {
  const { collegeSettings } = useAuth();
  const { departments, courses, subjects } = useAcademicReferences();

  const { data: students = [], isLoading } = useQuery({ queryKey: ["students"], queryFn: () => getStudents() });
  const { data: teachers = [] } = useQuery({ queryKey: ["teachers"], queryFn: getTeachers });
  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries"],
    queryFn: () => getAttendanceSummaries(),
  });
  const { data: fees = [] } = useQuery({ queryKey: ["fees"], queryFn: () => getFees() });
  const { data: notices = [] } = useQuery({ queryKey: ["notices"], queryFn: getNotices });
  const { data: exams = [] } = useQuery({ queryKey: ["examinations"], queryFn: () => getExaminations() });
  const { data: auditLogs = [] } = useQuery({ queryKey: ["auditLogs"], queryFn: getAuditLogs });

  if (isLoading) return <DashboardSkeleton />;

  const activeStudents = students.filter((s) => s.status === "active").length;
  const activeTeachers = teachers.filter((t) => t.status === "active").length;
  const shortageCount = summaries.filter((s) => s.isShortage).length;
  const pendingFeesTotal = fees.reduce((sum, f) => sum + f.balanceAmount, 0);

  const deptChartData = departments.map((d) => ({
    code: d.code,
    students: students.filter((s) => s.departmentId === d.departmentId).length,
    subjects: subjects.filter((sub) => sub.departmentId === d.departmentId).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administration Overview"
        description={`${collegeSettings.collegeName} · Institutional Command Center`}
        actions={
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/reports">View Reports</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/users">Provision Account</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Students"
          value={activeStudents}
          subtitle={`${students.length} total enrolled`}
          icon={GraduationCap}
        />
        <StatCard
          title="Active Faculty"
          value={activeTeachers}
          subtitle={`${departments.length} departments · ${courses.length} courses`}
          icon={Users}
        />
        <StatCard
          title="Attendance Shortages"
          value={shortageCount}
          subtitle={`Subject enrollments < ${collegeSettings.attendanceThreshold}%`}
          icon={AlertTriangle}
          tone={shortageCount > 0 ? "destructive" : "success"}
        />
        <StatCard
          title="Pending Fee Balance"
          value={`₹${pendingFeesTotal.toLocaleString("en-IN")}`}
          subtitle={`${fees.filter((f) => f.balanceAmount > 0).length} accounts with balance`}
          icon={CreditCard}
          tone={pendingFeesTotal > 0 ? "warning" : "success"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              Department Enrollment & Curriculum
            </CardTitle>
            <CardDescription>Students and subjects configured by department</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="students" name="Students" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="subjects" name="Subjects" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Recent Administrative Audit Activity
            </CardTitle>
            <CardDescription>Immutable action trail across sensitive operations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {auditLogs.slice(0, 5).map((log) => (
              <div
                key={log.logId}
                className="flex items-start justify-between gap-2 rounded-md border p-3 text-xs"
              >
                <div>
                  <p className="font-semibold">{log.action}</p>
                  <p className="text-muted-foreground">
                    {log.actorEmail ?? log.actorUid} · {log.resourceType}/{log.resourceId}
                  </p>
                </div>
                <span className="shrink-0 text-muted-foreground">{log.createdAt.slice(0, 10)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              Latest Notices
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {notices.slice(0, 4).map((n) => (
              <div key={n.noticeId} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <span className="font-medium truncate pr-2">{n.title}</span>
                <Badge variant="secondary">{n.category}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Examinations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {exams.slice(0, 4).map((ex) => (
              <div key={ex.examId} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <p className="font-medium">{ex.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {ex.examDate} · {ex.venue}
                  </p>
                </div>
                <Badge>{ex.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
