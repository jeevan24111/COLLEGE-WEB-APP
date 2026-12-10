import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCheck, ClipboardCheck, UserCheck, UserX } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useTeacherScope } from "@/hooks/useCollegeData";
import { submitAttendanceSession } from "@/services/attendance/attendanceService";
import { getStudents } from "@/services/users/userService";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";

function MarkAttendanceContent() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const { assigned } = useTeacherScope(uid);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [topic, setTopic] = useState("");
  const [statusMap, setStatusMap] = useState<Record<string, "present" | "absent">>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (assigned.length === 0) return;
    const qpSec = searchParams.get("sectionId");
    const qpSub = searchParams.get("subjectId");
    const matched = assigned.find(
      (a) => (!qpSec || a.sectionId === qpSec) && (!qpSub || a.subjectId === qpSub)
    );
    if (!selectedAssignmentId) {
      setSelectedAssignmentId((matched ?? assigned[0])?.assignmentId ?? "");
    }
  }, [assigned, searchParams, selectedAssignmentId]);

  const activeAssignment = assigned.find((a) => a.assignmentId === selectedAssignmentId);

  const { data: students = [] } = useQuery({
    queryKey: ["students", activeAssignment?.sectionId],
    queryFn: () => getStudents({ sectionId: activeAssignment!.sectionId }),
    enabled: Boolean(activeAssignment?.sectionId),
  });

  useEffect(() => {
    const next: Record<string, "present" | "absent"> = {};
    for (const s of students) {
      next[s.studentId] = statusMap[s.studentId] ?? "present";
    }
    setStatusMap(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const s of students) {
      if ((statusMap[s.studentId] ?? "present") === "present") present += 1;
      else absent += 1;
    }
    return { present, absent, total: students.length };
  }, [students, statusMap]);

  const markAll = (value: "present" | "absent") => {
    const next: Record<string, "present" | "absent"> = {};
    for (const s of students) next[s.studentId] = value;
    setStatusMap(next);
  };

  const handleConfirmSubmit = async () => {
    if (!user || !activeAssignment || students.length === 0) return;
    setSubmitting(true);
    try {
      const result = await submitAttendanceSession(
        {
          subjectId: activeAssignment.subjectId,
          sectionId: activeAssignment.sectionId,
          date,
          startTime,
          endTime,
          topic,
          records: students.map((s) => ({
            studentId: s.studentId,
            studentUid: s.uid,
            usn: s.usn,
            studentName: s.displayName,
            status: statusMap[s.studentId] ?? "present",
          })),
        },
        user
      );
      await queryClient.invalidateQueries({ queryKey: ["attendanceSummaries"] });
      await queryClient.invalidateQueries({ queryKey: ["classSessions"] });
      await queryClient.invalidateQueries({ queryKey: ["attendanceRecords"] });
      setConfirmOpen(false);
      toast.success(
        `Attendance saved for ${result.recordedCount} students (Session ${result.sessionId}).`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save attendance session.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mark Class Attendance"
        description="Idempotent session recording. Duplicate sessions for the same subject, section, date, and start time are blocked automatically."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Attendance", href: "/teacher/attendance" },
          { label: "Mark" },
        ]}
      />

      {assigned.length === 0 ? (
        <EmptyState
          title="No assigned classes"
          description="You must be assigned to a subject and section before recording attendance."
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Session Details</CardTitle>
              <CardDescription>Choose an assigned subject/section and session slot</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="assignment-select">Assigned Subject & Section</Label>
                <NativeSelect
                  id="assignment-select"
                  value={selectedAssignmentId}
                  onChange={(e) => setSelectedAssignmentId(e.target.value)}
                >
                  {assigned.map((a) => (
                    <option key={a.assignmentId} value={a.assignmentId}>
                      {a.subjectCode} — {a.subjectName} ({a.sectionName})
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="session-date">Date</Label>
                <Input
                  id="session-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="start-time">Start</Label>
                  <Input
                    id="start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="end-time">End</Label>
                  <Input
                    id="end-time"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                <Label htmlFor="topic">Lesson / Topic Covered (Optional)</Label>
                <Input
                  id="topic"
                  placeholder="e.g., TCP Congestion Control & Window Scaling"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Student Attendance Sheet ({counts.total} Students)</CardTitle>
                <CardDescription>
                  Present: <strong className="text-success">{counts.present}</strong> · Absent:{" "}
                  <strong className="text-destructive">{counts.absent}</strong>
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => markAll("present")}>
                  <CheckCheck className="h-4 w-4 text-success" />
                  Mark All Present
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => markAll("absent")}>
                  <UserX className="h-4 w-4 text-destructive" />
                  Mark All Absent
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {students.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active students in this section.</p>
              ) : (
                students.map((student) => {
                  const status = statusMap[student.studentId] ?? "present";
                  const isPresent = status === "present";
                  return (
                    <div
                      key={student.studentId}
                      className={cn(
                        "flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
                        isPresent
                          ? "border-border/80 bg-background/40 hover:border-border"
                          : "border-destructive/30 bg-destructive/5"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2.5 w-2.5 shrink-0 rounded-full ring-4",
                            isPresent
                              ? "bg-success ring-success/15"
                              : "bg-destructive ring-destructive/15"
                          )}
                        />
                        <div>
                          <p className="text-sm font-semibold text-foreground">{student.displayName}</p>
                          <p className="text-xs text-muted-foreground font-mono">USN: {student.usn}</p>
                        </div>
                      </div>
                      <div
                        role="group"
                        aria-label={`Attendance status for ${student.displayName}`}
                        className="inline-flex w-fit items-center gap-1 rounded-lg border border-border/80 bg-muted/60 p-1"
                      >
                        <button
                          type="button"
                          aria-pressed={isPresent}
                          onClick={() =>
                            setStatusMap((prev) => ({ ...prev, [student.studentId]: "present" }))
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            isPresent
                              ? "bg-success text-success-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Present
                        </button>
                        <button
                          type="button"
                          aria-pressed={!isPresent}
                          onClick={() =>
                            setStatusMap((prev) => ({ ...prev, [student.studentId]: "absent" }))
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            !isPresent
                              ? "bg-destructive text-destructive-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Absent
                        </button>
                      </div>
                    </div>
                  );
                })
              )}

              {students.length > 0 ? (
                <div className="flex flex-col gap-3 border-t border-border/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Summary:{" "}
                    <span className="font-semibold text-success">{counts.present} Present</span> ·{" "}
                    <span className="font-semibold text-destructive">{counts.absent} Absent</span>
                  </p>
                  <Button type="button" onClick={() => setConfirmOpen(true)}>
                    <ClipboardCheck className="h-4 w-4" />
                    Review & Submit Attendance
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="Confirm Attendance Submission"
            description={`Submit attendance for ${activeAssignment?.subjectCode ?? ""} on ${date} (${startTime}–${endTime})? Present: ${counts.present}, Absent: ${counts.absent}. Any subsequent changes will require an audited correction reason.`}
            confirmLabel="Submit Attendance"
            loading={submitting}
            onConfirm={handleConfirmSubmit}
          />
        </>
      )}
    </div>
  );
}

export function TeacherAttendanceMarkView() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading attendance sheet…</div>}>
      <MarkAttendanceContent />
    </Suspense>
  );
}
