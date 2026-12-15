import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Award, CheckCircle2, ClipboardEdit } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences, useTeacherScope } from "@/hooks/useCollegeData";
import { getStudents } from "@/services/users/userService";
import {
  getInternalMarks,
  saveTeacherInternalMark,
  toggleInternalMarkPublished,
} from "@/services/vtu/vtuService";
import {
  INTERNAL_ASSESSMENT_FORMATS,
  VTU_GRADE_OPTIONS,
  getFormatLabel,
  isPassingGrade,
  recommendVtuGrade,
  type InternalAssessmentFormat,
} from "@/lib/utils/vtuGrades";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export function TeacherInternalMarksView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();

  const { assigned } = useTeacherScope(uid);
  const { semesters } = useAcademicReferences();

  const [assignmentId, setAssignmentId] = useState("");
  const [studentUid, setStudentUid] = useState("");
  const [semesterId, setSemesterId] = useState("sem-5");
  const [format, setFormat] = useState<InternalAssessmentFormat>("assignment");
  const [assessmentTitle, setAssessmentTitle] = useState("Assignment 1");
  const [marks, setMarks] = useState("18");
  const [maxMarks, setMaxMarks] = useState("20");
  const [grade, setGrade] = useState<string>("O");
  const [remarks, setRemarks] = useState("");
  const [publishNow, setPublishNow] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (assigned.length > 0 && !assignmentId) {
      setAssignmentId(assigned[0]!.assignmentId);
    }
  }, [assigned, assignmentId]);

  const activeAssignment = assigned.find((a) => a.assignmentId === assignmentId) ?? assigned[0];

  const { data: sectionStudents = [] } = useQuery({
    queryKey: ["students", activeAssignment?.sectionId],
    queryFn: () => getStudents({ sectionId: activeAssignment!.sectionId }),
    enabled: Boolean(activeAssignment?.sectionId),
  });

  useEffect(() => {
    if (sectionStudents.length > 0 && !sectionStudents.some((s) => s.uid === studentUid)) {
      setStudentUid(sectionStudents[0]!.uid);
    }
  }, [sectionStudents, studentUid]);

  const allSemesterOptions = useMemo(() => {
    const byNum = new Map<number, (typeof semesters)[number]>();
    for (const s of [...semesters].sort((a, b) => a.number - b.number)) {
      const existing = byNum.get(s.number);
      if (!existing || s.semesterId === `sem-${s.number}`) {
        byNum.set(s.number, s);
      }
    }
    return Array.from(byNum.values()).sort((a, b) => a.number - b.number);
  }, [semesters]);

  const { data: uploadedMarks = [] } = useQuery({
    queryKey: ["internalMarks", "teacher", uid],
    queryFn: () => getInternalMarks({ teacherUid: uid }),
    enabled: Boolean(uid),
  });

  const handleFormatChange = (nextFormat: InternalAssessmentFormat) => {
    setFormat(nextFormat);
    const meta = INTERNAL_ASSESSMENT_FORMATS.find((f) => f.value === nextFormat);
    if (meta) {
      setMaxMarks(String(meta.defaultMax));
      setAssessmentTitle(meta.label.split("(")[0]!.trim());
      setGrade(recommendVtuGrade(Number(marks), meta.defaultMax));
    }
  };

  const handleMarksChange = (nextMarks: string, nextMax = maxMarks) => {
    setMarks(nextMarks);
    const m = Number(nextMarks);
    const mx = Number(nextMax);
    if (Number.isFinite(m) && Number.isFinite(mx) && mx > 0) {
      setGrade(recommendVtuGrade(m, mx));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeAssignment) return;
    const stu = sectionStudents.find((s) => s.uid === studentUid) ?? sectionStudents[0];
    if (!stu) {
      toast.error("No student selected in this section.");
      return;
    }
    const obtained = Number(marks);
    const max = Number(maxMarks);
    if (!Number.isFinite(obtained) || !Number.isFinite(max) || max <= 0 || obtained < 0 || obtained > max) {
      toast.error(`Marks obtained must be between 0 and ${max || 100}.`);
      return;
    }

    setSaving(true);
    try {
      const pass = isPassingGrade(grade) && obtained / max >= 0.4;
      await saveTeacherInternalMark(
        {
          studentId: stu.studentId,
          studentUid: stu.uid,
          usn: stu.usn,
          studentName: stu.displayName,
          subjectId: activeAssignment.subjectId,
          subjectCode: activeAssignment.subjectCode ?? activeAssignment.subjectId,
          subjectName: activeAssignment.subjectName ?? activeAssignment.subjectId,
          semesterId,
          sectionId: activeAssignment.sectionId,
          format,
          assessmentTitle: assessmentTitle.trim() || getFormatLabel(format),
          marksObtained: obtained,
          maxMarks: max,
          grade: grade.trim(),
          resultStatus: grade === "Ab" ? "absent" : pass ? "pass" : "fail",
          remarks: remarks.trim(),
          isPublished: publishNow,
        },
        user
      );
      await queryClient.invalidateQueries({ queryKey: ["internalMarks"] });
      toast.success(
        `${assessmentTitle || getFormatLabel(format)} marks (${obtained}/${max}, Grade ${grade}) uploaded for ${stu.displayName}.`
      );
      setRemarks("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save internal marks.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Internal Marks & Grade Upload"
        description="Upload Assignment, IA Test, Practical, Viva, Project, or Seminar marks and assign VTU grades for your classes."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Internal Marks & Grades" },
        ]}
      />

      {assigned.length === 0 ? (
        <EmptyState
          title="No assigned classes"
          description="You must be assigned to at least one subject and section before uploading internal marks."
          icon={Award}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardEdit className="h-4 w-4 text-primary" />
                Upload Internal Marks
              </CardTitle>
              <CardDescription>
                Supports Assignment, Practical, Viva, Project, IA Test &amp; VTU Grades
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="im-subject">Subject &amp; Section</Label>
                  <NativeSelect
                    id="im-subject"
                    value={activeAssignment?.assignmentId ?? ""}
                    onChange={(e) => setAssignmentId(e.target.value)}
                  >
                    {assigned.map((a) => (
                      <option key={a.assignmentId} value={a.assignmentId}>
                        {a.subjectCode} — {a.sectionName}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="im-student">Student</Label>
                  <NativeSelect
                    id="im-student"
                    value={studentUid}
                    onChange={(e) => setStudentUid(e.target.value)}
                  >
                    {sectionStudents.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.usn} — {s.displayName}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="im-sem">Semester</Label>
                  <NativeSelect
                    id="im-sem"
                    value={semesterId}
                    onChange={(e) => setSemesterId(e.target.value)}
                  >
                    {allSemesterOptions.map((s) => (
                      <option key={s.semesterId} value={s.semesterId}>
                        {s.label}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="im-format">Assessment Format</Label>
                  <NativeSelect
                    id="im-format"
                    value={format}
                    onChange={(e) => handleFormatChange(e.target.value as InternalAssessmentFormat)}
                  >
                    {INTERNAL_ASSESSMENT_FORMATS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="im-title">Assessment Title / Label</Label>
                  <Input
                    id="im-title"
                    value={assessmentTitle}
                    onChange={(e) => setAssessmentTitle(e.target.value)}
                    placeholder="e.g., IA-1, Lab Viva 2, Mini Project"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="im-marks">Marks Obtained</Label>
                    <Input
                      id="im-marks"
                      type="number"
                      min="0"
                      step="0.5"
                      value={marks}
                      onChange={(e) => handleMarksChange(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="im-max">Max Marks</Label>
                    <Input
                      id="im-max"
                      type="number"
                      min="1"
                      value={maxMarks}
                      onChange={(e) => {
                        setMaxMarks(e.target.value);
                        handleMarksChange(marks, e.target.value);
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="im-grade">Grade Option (VTU Scale)</Label>
                  <NativeSelect
                    id="im-grade"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                  >
                    {VTU_GRADE_OPTIONS.map((g) => (
                      <option key={g.grade} value={g.grade}>
                        {g.label}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="im-remarks">Evaluation Remarks (Optional)</Label>
                  <Input
                    id="im-remarks"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g., Good implementation & viva explanation"
                  />
                </div>

                <div className="flex items-center justify-between rounded-md border p-2.5">
                  <span className="text-xs font-medium">Publish to student portal</span>
                  <Switch checked={publishNow} onCheckedChange={setPublishNow} />
                </div>

                <Button type="submit" className="w-full" disabled={saving || sectionStudents.length === 0}>
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? "Uploading Marks…" : "Save Internal Marks & Grade"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-2">
            {uploadedMarks.length === 0 ? (
              <EmptyState
                title="No internal marks uploaded yet"
                description="Upload Assignment, Practical, Viva, Project, or IA Test marks on the left."
                icon={Award}
              />
            ) : (
              uploadedMarks.map((m) => (
                <Card key={m.markId}>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{getFormatLabel(m.format)}</Badge>
                        <span className="text-xs font-semibold text-primary">
                          {m.assessmentTitle}
                        </span>
                      </div>
                      <p className="text-sm font-semibold">
                        {m.usn} — {m.studentName} · {m.subjectCode}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Marks: <strong>{m.marksObtained} / {m.maxMarks}</strong> · Grade:{" "}
                        <strong>{m.grade}</strong> ({m.resultStatus.toUpperCase()})
                        {m.remarks ? ` · Note: ${m.remarks}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={m.isPublished ? "success" : "warning"}>
                        {m.isPublished ? "Published" : "Draft"}
                      </Badge>
                      {user ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await toggleInternalMarkPublished(m, !m.isPublished, user);
                            await queryClient.invalidateQueries({ queryKey: ["internalMarks"] });
                            toast.success(
                              m.isPublished ? "Moved internal mark back to draft." : "Published to student portal."
                            );
                          }}
                        >
                          {m.isPublished ? "Unpublish" : "Publish"}
                        </Button>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
