"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getAcademicYears,
  getCourses,
  getDepartments,
  getSections,
  getSemesters,
  saveSection,
  saveSemester,
} from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

export default function AdminSectionsAndSemestersPage() {
  const queryClient = useQueryClient();
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: academicYears = [] } = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });

  const [semNum, setSemNum] = useState("6");
  const [semLabel, setSemLabel] = useState("Semester 6");
  const [secName, setSecName] = useState("");
  const [secDept, setSecDept] = useState("dept-cse");
  const [secSem, setSecSem] = useState("sem-5");

  const handleAddSem = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSemester({
      number: Number(semNum) || 1,
      label: semLabel.trim(),
      academicYearId: academicYears[0]?.academicYearId ?? "ay-2026-27",
      courseId: courses[0]?.courseId ?? "course-be-cse",
      isCurrent: false,
    });
    await queryClient.invalidateQueries({ queryKey: ["semesters"] });
    toast.success("Semester added.");
  };

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secName.trim()) return;
    await saveSection({
      name: secName.trim(),
      departmentId: secDept,
      courseId: courses[0]?.courseId ?? "course-be-cse",
      semesterId: secSem,
      academicYearId: academicYears[0]?.academicYearId ?? "ay-2026-27",
      capacity: 60,
    });
    setSecName("");
    await queryClient.invalidateQueries({ queryKey: ["sections"] });
    toast.success("Section created.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semesters & Sections"
        description="Organize semesters and student class sections."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Semesters & Sections" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Semesters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddSem} className="flex flex-wrap gap-2">
              <Input className="w-24" type="number" value={semNum} onChange={(e) => setSemNum(e.target.value)} placeholder="#" />
              <Input className="flex-1" value={semLabel} onChange={(e) => setSemLabel(e.target.value)} placeholder="Semester 6" />
              <Button type="submit">Add</Button>
            </form>
            <div className="space-y-2">
              {semesters.map((s) => (
                <div key={s.semesterId} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span className="font-medium">{s.label}</span>
                  <Badge variant={s.isCurrent ? "default" : "secondary"}>
                    {s.isCurrent ? "Current" : s.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddSection} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label>Section Name</Label>
                <Input value={secName} onChange={(e) => setSecName(e.target.value)} placeholder="CSE 5th Sem — Section C" />
              </div>
              <div className="space-y-1">
                <Label>Department</Label>
                <NativeSelect value={secDept} onChange={(e) => setSecDept(e.target.value)}>
                  {departments.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>{d.code}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Semester</Label>
                <NativeSelect value={secSem} onChange={(e) => setSecSem(e.target.value)}>
                  {semesters.map((s) => (
                    <option key={s.semesterId} value={s.semesterId}>{s.label}</option>
                  ))}
                </NativeSelect>
              </div>
              <Button type="submit" className="sm:col-span-2">Add Section</Button>
            </form>
            <div className="space-y-2 border-t pt-3">
              {sections.map((sec) => (
                <div key={sec.sectionId} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <div>
                    <p className="font-medium">{sec.name}</p>
                    <p className="text-xs text-muted-foreground">Capacity: {sec.capacity ?? 60}</p>
                  </div>
                  <Badge variant="success">{sec.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

