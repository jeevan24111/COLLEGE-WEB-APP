"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getSections,
  getSubjects,
  getTeacherAssignments,
  getTeachers,
  saveTeacherAssignment,
} from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

export default function AdminTeacherAssignmentsPage() {
  const queryClient = useQueryClient();
  const { data: teachers = [] } = useQuery({ queryKey: ["teachers"], queryFn: getTeachers });
  const { data: subjects = [] } = useQuery({ queryKey: ["subjects"], queryFn: getSubjects });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });
  const { data: assignments = [] } = useQuery({
    queryKey: ["teacherAssignments"],
    queryFn: () => getTeacherAssignments(),
  });

  const [teacherUid, setTeacherUid] = useState("tch-uid-1");
  const [subjectId, setSubjectId] = useState("sub-21cs51");
  const [sectionId, setSectionId] = useState("sec-cse-5a");

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = teachers.find((x) => x.uid === teacherUid) ?? teachers[0];
    const sub = subjects.find((x) => x.subjectId === subjectId) ?? subjects[0];
    const sec = sections.find((x) => x.sectionId === sectionId) ?? sections[0];
    if (!t || !sub || !sec) return;

    await saveTeacherAssignment({
      teacherId: t.teacherId,
      teacherUid: t.uid,
      teacherName: t.displayName,
      subjectId: sub.subjectId,
      subjectCode: sub.subjectCode,
      subjectName: sub.subjectName,
      academicYearId: sec.academicYearId,
      semesterId: sec.semesterId,
      sectionId: sec.sectionId,
      sectionName: sec.name,
    });
    await queryClient.invalidateQueries({ queryKey: ["teacherAssignments"] });
    toast.success(`Assigned ${t.displayName} to ${sub.subjectCode} (${sec.name}).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Subject & Section Assignments"
        description="Controls which faculty members can mark attendance and post assignments for each class."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Teacher Assignments" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assign Faculty</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAssign} className="space-y-3">
              <div className="space-y-1">
                <Label>Faculty Member</Label>
                <NativeSelect value={teacherUid} onChange={(e) => setTeacherUid(e.target.value)}>
                  {teachers.map((t) => (
                    <option key={t.uid} value={t.uid}>
                      {t.displayName} ({t.employeeId})
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Subject</Label>
                <NativeSelect value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  {subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectCode} — {s.subjectName}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Section</Label>
                <NativeSelect value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                  {sections.map((sec) => (
                    <option key={sec.sectionId} value={sec.sectionId}>{sec.name}</option>
                  ))}
                </NativeSelect>
              </div>
              <Button type="submit" className="w-full">Save Assignment</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-2.5 lg:col-span-2">
          {assignments.map((a) => (
            <Card key={a.assignmentId}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">
                    {a.teacherName} → {a.subjectCode} ({a.subjectName})
                  </p>
                  <p className="text-xs text-muted-foreground">{a.sectionName}</p>
                </div>
                <Badge variant="success">{a.status}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

