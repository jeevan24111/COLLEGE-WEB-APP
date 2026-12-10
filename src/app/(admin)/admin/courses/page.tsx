"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getAcademicYears,
  getCourses,
  getDepartments,
  saveAcademicYear,
  saveCourse,
} from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export default function AdminCoursesPage() {
  const queryClient = useQueryClient();
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: academicYears = [] } = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });

  const [courseName, setCourseName] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [deptId, setDeptId] = useState("dept-cse");
  const [duration, setDuration] = useState("4");

  const [ayLabel, setAyLabel] = useState("");
  const [ayStart, setAyStart] = useState("2027-08-01");
  const [ayEnd, setAyEnd] = useState("2028-06-30");
  const [ayCurrent, setAyCurrent] = useState(false);

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim() || !courseCode.trim()) return;
    await saveCourse({
      name: courseName.trim(),
      code: courseCode.trim(),
      departmentId: deptId,
      durationYears: Number(duration) || 4,
    });
    setCourseName("");
    setCourseCode("");
    await queryClient.invalidateQueries({ queryKey: ["courses"] });
    toast.success("Course saved.");
  };

  const handleSaveYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ayLabel.trim()) return;
    await saveAcademicYear({
      label: ayLabel.trim(),
      startDate: ayStart,
      endDate: ayEnd,
      isCurrent: ayCurrent,
    });
    setAyLabel("");
    await queryClient.invalidateQueries({ queryKey: ["academicYears"] });
    toast.success("Academic year saved.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses & Academic Years"
        description="Configure degree programs and institutional academic calendars."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Courses & Years" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Courses / Branches</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveCourse} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label>Course Name</Label>
                <Input value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="B.E. Mechanical Engineering" />
              </div>
              <div className="space-y-1">
                <Label>Code</Label>
                <Input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="BE-ME" />
              </div>
              <div className="space-y-1">
                <Label>Department</Label>
                <NativeSelect value={deptId} onChange={(e) => setDeptId(e.target.value)}>
                  {departments.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>{d.code}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Duration (Years)</Label>
                <Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full">Add Course</Button>
              </div>
            </form>
            <div className="space-y-2 border-t pt-3">
              {courses.map((c) => (
                <div key={c.courseId} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <div>
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.code} · {c.durationYears} Years</p>
                  </div>
                  <Badge variant="success">{c.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Academic Years</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveYear} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Label</Label>
                <Input value={ayLabel} onChange={(e) => setAyLabel(e.target.value)} placeholder="2027–28" />
              </div>
              <div className="flex items-center justify-between pt-5">
                <Label>Set as Current</Label>
                <Switch checked={ayCurrent} onCheckedChange={setAyCurrent} />
              </div>
              <div className="space-y-1">
                <Label>Start Date</Label>
                <Input type="date" value={ayStart} onChange={(e) => setAyStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>End Date</Label>
                <Input type="date" value={ayEnd} onChange={(e) => setAyEnd(e.target.value)} />
              </div>
              <Button type="submit" className="sm:col-span-2">Add Academic Year</Button>
            </form>
            <div className="space-y-2 border-t pt-3">
              {academicYears.map((y) => (
                <div key={y.academicYearId} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <div>
                    <p className="font-medium">{y.label}</p>
                    <p className="text-xs text-muted-foreground">{y.startDate} to {y.endDate}</p>
                  </div>
                  <Badge variant={y.isCurrent ? "default" : "secondary"}>
                    {y.isCurrent ? "Current" : y.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

