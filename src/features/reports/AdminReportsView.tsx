"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, Printer } from "lucide-react";
import { getAttendanceSummaries } from "@/services/attendance/attendanceService";
import { getResults } from "@/services/examinations/examinationService";
import { getFees } from "@/services/fees/feeService";
import { getStudents, getTeachers } from "@/services/users/userService";
import { downloadCsvFile, generateCsvContent } from "@/lib/utils/csv";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AdminReportsView() {
  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => getStudents() });
  const { data: teachers = [] } = useQuery({ queryKey: ["teachers"], queryFn: getTeachers });
  const { data: summaries = [] } = useQuery({
    queryKey: ["attendanceSummaries"],
    queryFn: () => getAttendanceSummaries(),
  });
  const { data: fees = [] } = useQuery({ queryKey: ["fees"], queryFn: () => getFees() });
  const { data: results = [] } = useQuery({ queryKey: ["results"], queryFn: () => getResults() });

  const exportAttendance = () => {
    const csv = generateCsvContent(
      ["Student ID", "Subject", "Attended", "Total", "Percentage", "Shortage"],
      summaries.map((s) => [
        s.studentId,
        s.subjectCode ?? s.subjectId,
        s.attendedClasses,
        s.totalClasses,
        `${s.percentage}%`,
        s.isShortage ? "YES" : "NO",
      ])
    );
    downloadCsvFile("gecmh-attendance-report.csv", csv);
  };

  const exportFees = () => {
    const csv = generateCsvContent(
      ["USN", "Student", "Description", "Total", "Paid", "Balance", "Status", "Due Date"],
      fees.map((f) => [
        f.usn ?? f.studentId,
        f.studentName ?? "",
        f.description,
        f.totalAmount,
        f.paidAmount,
        f.balanceAmount,
        f.status,
        f.dueDate,
      ])
    );
    downloadCsvFile("gecmh-fee-report.csv", csv);
  };

  const exportResults = () => {
    const csv = generateCsvContent(
      ["USN", "Student", "Subject", "Marks", "Max Marks", "Grade", "Status", "Published"],
      results.map((r) => [
        r.usn ?? r.studentId,
        r.studentName ?? "",
        r.subjectCode ?? r.subjectId,
        r.marksObtained,
        r.maxMarks,
        r.grade,
        r.resultStatus,
        r.isPublished ? "YES" : "NO",
      ])
    );
    downloadCsvFile("gecmh-academic-results.csv", csv);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institutional Reports & Exports"
        description="Generate CSV exports and print-friendly institutional compliance summaries."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Reports" },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Report Summary
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Attendance Compliance Report</CardTitle>
            <CardDescription>{summaries.length} student-subject records</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" onClick={exportAttendance}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fee Collection & Balance Report</CardTitle>
            <CardDescription>{fees.length} institutional fee ledgers</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" onClick={exportFees}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Academic Results Report</CardTitle>
            <CardDescription>{results.length} grade records</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" onClick={exportResults}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Student & Faculty Census</CardTitle>
            <CardDescription>
              {students.length} students · {teachers.length} faculty members
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const csv = generateCsvContent(
                  ["USN", "Name", "Email", "Department", "Status"],
                  students.map((s) => [s.usn, s.displayName, s.email, s.departmentId, s.status])
                );
                downloadCsvFile("gecmh-students-census.csv", csv);
              }}
            >
              <Download className="h-4 w-4" />
              Export Student Census
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
