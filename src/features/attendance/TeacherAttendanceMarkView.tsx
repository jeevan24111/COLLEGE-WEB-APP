import { Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCheck,
  ClipboardCheck,
  Clock,
  UserCheck,
  UserX,
  WifiOff,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences, useTeacherScope } from "@/hooks/useCollegeData";
import {
  getClassSessions,
  submitAttendanceSession,
} from "@/services/attendance/attendanceService";
import { getTimetables } from "@/services/timetable/timetableService";
import { getStudents, getTeachers } from "@/services/users/userService";
import {
  enqueueOfflineAttendance,
  isLikelyNetworkError,
} from "@/lib/utils/offlineAttendanceQueue";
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const { assigned } = useTeacherScope(uid);
  const { subjects } = useAcademicReferences();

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

  const { data: sectionSessions = [] } = useQuery({
    queryKey: ["classSessions", "section", activeAssignment?.sectionId],
    queryFn: () => getClassSessions({ sectionId: activeAssignment!.sectionId }),
    enabled: Boolean(activeAssignment?.sectionId),
  });

  const { data: sectionTimetable = [] } = useQuery({
    queryKey: ["timetables", "section", activeAssignment?.sectionId],
    queryFn: () => getTimetables({ sectionId: activeAssignment!.sectionId }),
    enabled: Boolean(activeAssignment?.sectionId),
  });

  const { data: teachers = [] } = useQuery({
    queryKey: ["teachers"],
    queryFn: getTeachers,
  });

  const bookedOnSelectedDate = useMemo(() => {
    const teacherMap = new Map(teachers.map((t) => [t.uid, t.displayName]));
    const subjectMap = new Map(subjects.map((s) => [s.subjectId, `${s.subjectCode} — ${s.subjectName}`]));
    return sectionSessions
      .filter((cs) => cs.date === date && cs.status === "completed")
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((cs) => ({
        ...cs,
        teacherName: teacherMap.get(cs.teacherUid) ?? "Faculty",
        subjectLabel: subjectMap.get(cs.subjectId) ?? cs.subjectId,
        isMine: cs.teacherUid === uid,
      }));
  }, [sectionSessions, date, teachers, subjects, uid]);

  const scheduledForWeekday = useMemo(() => {
    if (!date) return [];
    const dayIdx = new Date(`${date}T00:00:00`).getDay();
    const dayCode = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][dayIdx] ?? "";
    return sectionTimetable
      .filter((t) => t.dayOfWeek === dayCode && !t.isCancelled)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [sectionTimetable, date]);

  const conflictingBooking = useMemo(() => {
    if (!startTime || !endTime) return null;
    return (
      bookedOnSelectedDate.find(
        (b) => !(endTime <= b.startTime || startTime >= b.endTime)
      ) ?? null
    );
  }, [bookedOnSelectedDate, startTime, endTime]);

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
    if (conflictingBooking) {
      toast.error(
        `Time slot already booked by ${conflictingBooking.teacherName} (${conflictingBooking.startTime}–${conflictingBooking.endTime}).`
      );
      return;
    }

    const mappedRecords = students.map((s) => ({
      studentId: s.studentId,
      studentUid: s.uid,
      usn: s.usn,
      studentName: s.displayName,
      status: statusMap[s.studentId] ?? "present",
    }));

    const saveOfflineAndRedirect = () => {
      enqueueOfflineAttendance({
        queuedByUid: user.uid,
        subjectId: activeAssignment.subjectId,
        subjectCode: activeAssignment.subjectCode ?? activeAssignment.subjectId,
        sectionId: activeAssignment.sectionId,
        sectionName: activeAssignment.sectionName ?? activeAssignment.sectionId,
        date,
        startTime,
        endTime,
        topic,
        records: mappedRecords,
      });
      setConfirmOpen(false);
      toast.success("Offline mode: Attendance saved locally and will auto-sync when internet is back.");
      navigate("/teacher/attendance");
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      saveOfflineAndRedirect();
      return;
    }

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
          records: mappedRecords,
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
      navigate("/teacher/attendance");
    } catch (err) {
      if (isLikelyNetworkError(err)) {
        saveOfflineAndRedirect();
        return;
      }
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

              {/* Other Teachers' Booked & Scheduled Class Slots */}
              <div className="space-y-2 sm:col-span-2 lg:col-span-4 rounded-xl border bg-muted/25 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Booked &amp; Scheduled Slots for {activeAssignment?.sectionName ?? "Class"} on {date}
                  </p>
                  {typeof navigator !== "undefined" && !navigator.onLine ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-300">
                      <WifiOff className="h-3 w-3" />
                      Offline — Will Auto-Sync When Reconnected
                    </span>
                  ) : null}
                </div>

                {bookedOnSelectedDate.length === 0 && scheduledForWeekday.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    All time slots are free for this section on {date}.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {bookedOnSelectedDate.map((b) => (
                      <div
                        key={b.sessionId}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-xs",
                          b.isMine
                            ? "border-primary/30 bg-primary/10 text-primary dark:text-sky-300"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
                        )}
                      >
                        <span className="font-semibold">
                          {b.startTime}–{b.endTime}
                        </span>{" "}
                        · {b.subjectLabel} ·{" "}
                        <span className="font-medium">
                          Booked by {b.isMine ? "You" : b.teacherName}
                        </span>
                      </div>
                    ))}
                    {scheduledForWeekday
                      .filter(
                        (slot) =>
                          !bookedOnSelectedDate.some(
                            (b) => b.startTime === slot.startTime && b.endTime === slot.endTime
                          )
                      )
                      .map((slot) => (
                        <div
                          key={slot.slotId}
                          className="rounded-lg border border-border/80 bg-background/70 px-2.5 py-1.5 text-xs text-muted-foreground"
                        >
                          <span className="font-semibold text-foreground">
                            {slot.startTime}–{slot.endTime}
                          </span>{" "}
                          · Scheduled: {slot.subjectCode} ({slot.teacherName})
                        </div>
                      ))}
                  </div>
                )}

                {conflictingBooking ? (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Slot <strong>{conflictingBooking.startTime}–{conflictingBooking.endTime}</strong> in{" "}
                      <strong>{activeAssignment?.sectionName}</strong> is already booked by{" "}
                      <strong>{conflictingBooking.teacherName}</strong> ({conflictingBooking.subjectLabel}).
                      Select a non-overlapping time slot to mark attendance.
                    </span>
                  </div>
                ) : null}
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
                  <Button
                    type="button"
                    disabled={Boolean(conflictingBooking)}
                    onClick={() => setConfirmOpen(true)}
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    {conflictingBooking ? "Selected Slot Already Booked" : "Review & Submit Attendance"}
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
