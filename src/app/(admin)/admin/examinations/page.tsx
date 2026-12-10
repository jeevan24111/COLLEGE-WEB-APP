"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  createExamination,
  getAcademicYears,
  getExaminations,
  getSections,
  getSemesters,
  getSubjects,
  updateExaminationStatus,
} from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";

export default function AdminExaminationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: exams = [] } = useQuery({ queryKey: ["examinations"], queryFn: () => getExaminations() });
  const { data: subjects = [] } = useQuery({ queryKey: ["subjects"], queryFn: getSubjects });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });
  const { data: academicYears = [] } = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });

  const [title, setTitle] = useState("");
  const [examType, setExamType] = useState<"internal" | "semester" | "practical">("internal");
  const [subjectId, setSubjectId] = useState("sub-21cs51");
  const [semesterId, setSemesterId] = useState("sem-5");
  const [sectionId, setSectionId] = useState("sec-cse-5a");
  const [examDate, setExamDate] = useState("2026-12-24");
  const [startTime, setStartTime] = useState("09:30");
  const [endTime, setEndTime] = useState("11:00");
  const [venue, setVenue] = useState("Main Block — Hall A");
  const [instructions, setInstructions] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    const sub = subjects.find((s) => s.subjectId === subjectId);
    const conflict = exams.find(
      (ex) =>
        ex.status !== "cancelled" &&
        ex.examDate === examDate &&
        ex.sectionId === sectionId &&
        ex.startTime === startTime
    );
    if (conflict) {
      toast.error(`Schedule conflict with "${conflict.title}" on ${examDate} at ${startTime}.`);
      return;
    }

    await createExamination(
      {
        title: title.trim(),
        examType,
        subjectId,
        subjectCode: sub?.subjectCode,
        subjectName: sub?.subjectName,
        academicYearId: academicYears[0]?.academicYearId ?? "ay-2026-27",
        semesterId,
        sectionId,
        examDate,
        startTime,
        endTime,
        venue: venue.trim(),
        instructions: instructions.trim(),
      },
      user
    );
    setTitle("");
    setInstructions("");
    await queryClient.invalidateQueries({ queryKey: ["examinations"] });
    toast.success("Examination scheduled and students notified.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination Management"
        description="Schedule internal assessments, practicals, and semester exams with conflict detection."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Examinations" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Schedule Examination</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="space-y-1">
                <Label>Exam Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Internal Assessment II — SEPM" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Type</Label>
                  <NativeSelect value={examType} onChange={(e) => setExamType(e.target.value as "internal" | "semester" | "practical")}>
                    <option value="internal">Internal</option>
                    <option value="semester">Semester</option>
                    <option value="practical">Practical</option>
                  </NativeSelect>
                </div>
                <div className="space-y-1">
                  <Label>Subject</Label>
                  <NativeSelect value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                    {subjects.map((s) => (
                      <option key={s.subjectId} value={s.subjectId}>{s.subjectCode}</option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Semester</Label>
                  <NativeSelect value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
                    {semesters.map((s) => (
                      <option key={s.semesterId} value={s.semesterId}>{s.label}</option>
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
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label>Date</Label>
                  <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Start</Label>
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>End</Label>
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Venue</Label>
                <Input value={venue} onChange={(e) => setVenue(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Instructions</Label>
                <Textarea rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Schedule Examination</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {exams.map((ex) => (
            <Card key={ex.examId}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{ex.examType}</Badge>
                    <span className="font-semibold text-sm">{ex.title}</span>
                    <Badge variant={ex.status === "cancelled" ? "destructive" : "default"}>
                      {ex.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ex.examDate} · {ex.startTime}–{ex.endTime} · {ex.venue}
                  </p>
                </div>
                <div className="flex gap-2">
                  {ex.status !== "cancelled" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await updateExaminationStatus(ex.examId, "cancelled");
                        await queryClient.invalidateQueries({ queryKey: ["examinations"] });
                      }}
                    >
                      Cancel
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

