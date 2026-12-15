import { useQuery } from "@tanstack/react-query";
import { Award, BarChart3, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAttendanceSummaries } from "@/services/attendance/attendanceService";
import { getResults } from "@/services/examinations/examinationService";
import { getBatches } from "@/services/batches/batchService";
import { getInternalMarks } from "@/services/vtu/vtuService";
import { getFormatLabel } from "@/lib/utils/vtuGrades";
import { calculateOverallAttendance } from "@/lib/utils/attendance";
import type { StudentRecord } from "@/types/domain";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface TeacherStudentAnalyticsModalProps {
  student: StudentRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  threshold: number;
}

export function TeacherStudentAnalyticsModal({
  student,
  open,
  onOpenChange,
  threshold,
}: TeacherStudentAnalyticsModalProps) {
  const uid = student?.uid ?? "";
  const sectionId = student?.sectionId ?? "";

  const { data: summaries = [], isLoading: loadingAtt } = useQuery({
    queryKey: ["attendanceSummaries", "student", uid],
    queryFn: () => getAttendanceSummaries({ studentUid: uid }),
    enabled: open && Boolean(uid),
  });

  const { data: results = [], isLoading: loadingRes } = useQuery({
    queryKey: ["results", "student", uid],
    queryFn: () => getResults({ studentUid: uid, publishedOnly: true }),
    enabled: open && Boolean(uid),
  });

  const { data: internalMarks = [] } = useQuery({
    queryKey: ["internalMarks", "student", uid],
    queryFn: () => getInternalMarks({ studentUid: uid }),
    enabled: open && Boolean(uid),
  });

  const { data: batches = [] } = useQuery({
    queryKey: ["studentBatches", uid, sectionId],
    queryFn: () => getBatches({ sectionId, studentUid: uid }),
    enabled: open && Boolean(uid && sectionId),
  });

  if (!student) return null;

  const overall = calculateOverallAttendance(summaries, threshold);
  const chartData = summaries.map((s) => ({
    code: s.subjectCode ?? s.subjectId,
    subjectName: s.subjectName ?? s.subjectId,
    percentage: s.percentage,
    attended: s.attendedClasses,
    total: s.totalClasses,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="text-lg">{student.displayName}</DialogTitle>
              <DialogDescription className="font-mono text-xs">
                USN: {student.usn} · {student.email}
              </DialogDescription>
            </div>
            <Badge variant={overall.isShortage ? "destructive" : "success"}>
              {overall.total > 0
                ? `${overall.percentage}% Overall (${overall.attended}/${overall.total})`
                : "No Attendance Recorded"}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Batch Membership Badges */}
          {batches.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
              <Users className="h-3.5 w-3.5 text-primary" />
              <span className="font-medium text-muted-foreground">Batches:</span>
              {batches.map((b) => (
                <Badge key={b.batchId} variant="outline">
                  {b.name}
                </Badge>
              ))}
            </div>
          ) : null}

          {/* Attendance Percentage Graph */}
          <div className="space-y-2 rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <BarChart3 className="h-4 w-4 text-primary" />
                Subject-Wise Attendance Graph (Threshold: {threshold}%)
              </h3>
            </div>
            {loadingAtt ? (
              <p className="py-8 text-center text-xs text-muted-foreground">Loading attendance…</p>
            ) : chartData.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No attendance sessions recorded for this student yet.
              </p>
            ) : (
              <>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                      <Tooltip
                        formatter={(val: number, _name, item) => [
                          `${val}% (${item.payload.attended}/${item.payload.total})`,
                          item.payload.subjectName,
                        ]}
                      />
                      <ReferenceLine y={threshold} stroke="#ef4444" strokeDasharray="4 4" />
                      <Bar dataKey="percentage" radius={[5, 5, 0, 0]}>
                        {chartData.map((entry, idx) => (
                          <Cell
                            key={`${entry.code}-${idx}`}
                            fill={entry.percentage >= threshold ? "#10b981" : "#ef4444"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid gap-2 pt-2 sm:grid-cols-2">
                  {summaries.map((s) => (
                    <div
                      key={s.summaryId}
                      className="flex items-center justify-between rounded-lg border bg-background/50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-semibold">{s.subjectCode ?? s.subjectId}</p>
                        <p className="truncate text-muted-foreground">{s.subjectName}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold">{s.percentage}%</p>
                        <p className="text-[11px] text-muted-foreground">
                          {s.attendedClasses}/{s.totalClasses} classes
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Exam Results & Internal Marks Section */}
          <div className="space-y-3 rounded-xl border p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Award className="h-4 w-4 text-primary" />
              Exam Results &amp; Internal Assessments
            </h3>
            {loadingRes ? (
              <p className="py-4 text-xs text-muted-foreground">Loading results…</p>
            ) : results.length === 0 && internalMarks.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">
                No exam results or faculty internal marks uploaded yet for this student.
              </p>
            ) : (
              <div className="space-y-3">
                {results.length > 0 ? (
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b bg-muted/50 uppercase text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Subject (Semester Result)</th>
                          <th className="px-3 py-2">Marks</th>
                          <th className="px-3 py-2">Grade</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {results.map((r) => (
                          <tr key={r.resultId}>
                            <td className="px-3 py-2 font-medium">
                              {r.subjectCode ?? r.subjectId} — {r.subjectName ?? ""}
                            </td>
                            <td className="px-3 py-2">
                              {r.marksObtained} / {r.maxMarks}
                            </td>
                            <td className="px-3 py-2 font-semibold">{r.grade}</td>
                            <td className="px-3 py-2">
                              <Badge variant={r.resultStatus === "pass" ? "success" : "destructive"}>
                                {r.resultStatus.toUpperCase()}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {internalMarks.length > 0 ? (
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b bg-muted/50 uppercase text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Internal Assessment</th>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2">Marks</th>
                          <th className="px-3 py-2">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {internalMarks.map((m) => (
                          <tr key={m.markId}>
                            <td className="px-3 py-2">
                              <span className="font-medium">{m.assessmentTitle}</span>{" "}
                              <span className="text-muted-foreground">({getFormatLabel(m.format)})</span>
                            </td>
                            <td className="px-3 py-2">{m.subjectCode}</td>
                            <td className="px-3 py-2">
                              {m.marksObtained} / {m.maxMarks}
                            </td>
                            <td className="px-3 py-2 font-semibold">{m.grade}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
