"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAcademicYears,
  getResults,
  getSemesters,
  getStudents,
  getSubjects,
  publishResultRecord,
  saveResultRecord,
} from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export default function AdminResultsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: results = [] } = useQuery({ queryKey: ["results"], queryFn: () => getResults() });
  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => getStudents() });
  const { data: subjects = [] } = useQuery({ queryKey: ["subjects"], queryFn: getSubjects });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: academicYears = [] } = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });

  const [studentUid, setStudentUid] = useState("stu-uid-1");
  const [subjectId, setSubjectId] = useState("sub-21cs52");
  const [semesterId, setSemesterId] = useState("sem-5");
  const [marks, setMarks] = useState("42");
  const [maxMarks, setMaxMarks] = useState("50");
  const [grade, setGrade] = useState("A");
  const [publishNow, setPublishNow] = useState(true);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const stu = students.find((s) => s.uid === studentUid) ?? students[0];
    const sub = subjects.find((s) => s.subjectId === subjectId) ?? subjects[0];
    if (!stu || !sub) return;

    const obtained = Number(marks);
    const max = Number(maxMarks);
    const pass = max > 0 && obtained / max >= 0.4;

    await saveResultRecord(
      {
        studentId: stu.studentId,
        studentUid: stu.uid,
        usn: stu.usn,
        studentName: stu.displayName,
        subjectId: sub.subjectId,
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        semesterId,
        academicYearId: academicYears[0]?.academicYearId ?? "ay-2026-27",
        marksObtained: obtained,
        maxMarks: max,
        grade: grade.trim().toUpperCase(),
        resultStatus: pass ? "pass" : "fail",
        isPublished: publishNow,
      },
      user
    );
    await queryClient.invalidateQueries({ queryKey: ["results"] });
    toast.success(publishNow ? "Result saved and published." : "Result saved as draft.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results Management"
        description="Record examination marks and publish official results to student portals."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Results" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Enter Student Result</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="space-y-1">
                <Label>Student</Label>
                <NativeSelect value={studentUid} onChange={(e) => setStudentUid(e.target.value)}>
                  {students.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.usn} — {s.displayName}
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
                <Label>Semester</Label>
                <NativeSelect value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
                  {semesters.map((s) => (
                    <option key={s.semesterId} value={s.semesterId}>{s.label}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label>Marks</Label>
                  <Input type="number" value={marks} onChange={(e) => setMarks(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Max</Label>
                  <Input type="number" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Grade</Label>
                  <Input value={grade} onChange={(e) => setGrade(e.target.value)} />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-md border p-2.5">
                <span className="text-xs font-medium">Publish immediately</span>
                <Switch checked={publishNow} onCheckedChange={setPublishNow} />
              </div>
              <Button type="submit" className="w-full">Save Result</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {results.map((r) => (
            <Card key={r.resultId}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">
                    {r.usn} — {r.studentName} · {r.subjectCode}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Marks: {r.marksObtained}/{r.maxMarks} · Grade: {r.grade} · {r.resultStatus.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.isPublished ? "success" : "warning"}>
                    {r.isPublished ? "Published" : "Draft"}
                  </Badge>
                  {!r.isPublished && user ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await publishResultRecord(r.resultId, user);
                        await queryClient.invalidateQueries({ queryKey: ["results"] });
                        toast.success("Result published.");
                      }}
                    >
                      Publish Now
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

