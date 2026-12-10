"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getCourses,
  getDepartments,
  getSemesters,
  getSubjects,
  saveSubject,
} from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

export default function AdminSubjectsPage() {
  const queryClient = useQueryClient();
  const { data: subjects = [] } = useQuery({ queryKey: ["subjects"], queryFn: getSubjects });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [deptId, setDeptId] = useState("dept-cse");
  const [semId, setSemId] = useState("sem-5");
  const [credits, setCredits] = useState("4");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    await saveSubject({
      subjectCode: code.trim(),
      subjectName: name.trim(),
      departmentId: deptId,
      courseId: courses[0]?.courseId ?? "course-be-cse",
      semesterId: semId,
      credits: Number(credits) || 3,
    });
    setCode("");
    setName("");
    await queryClient.invalidateQueries({ queryKey: ["subjects"] });
    toast.success("Subject added to curriculum.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects & Curriculum"
        description="Configure subject codes, credits, and link faculty via Teacher Assignments."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Subjects" },
        ]}
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/teacher-assignments">Assign Faculty to Subjects</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Subject</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="space-y-1">
                <Label>Subject Code</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="21CS56" />
              </div>
              <div className="space-y-1">
                <Label>Subject Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Cloud Computing" />
              </div>
              <div className="space-y-1">
                <Label>Department</Label>
                <NativeSelect value={deptId} onChange={(e) => setDeptId(e.target.value)}>
                  {departments.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>{d.code}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Semester</Label>
                  <NativeSelect value={semId} onChange={(e) => setSemId(e.target.value)}>
                    {semesters.map((s) => (
                      <option key={s.semesterId} value={s.semesterId}>{s.label}</option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1">
                  <Label>Credits</Label>
                  <Input type="number" value={credits} onChange={(e) => setCredits(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full">Save Subject</Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
          {subjects.map((sub) => (
            <Card key={sub.subjectId}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge>{sub.subjectCode}</Badge>
                  <span className="text-xs text-muted-foreground">{sub.credits} Credits</span>
                </div>
                <CardTitle className="mt-1 text-base">{sub.subjectName}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

