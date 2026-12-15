import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { ClipboardCheck, CloudUpload, Edit3, WifiOff } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useTeacherScope } from "@/hooks/useCollegeData";
import {
  correctAttendanceRecord,
  getAttendanceRecords,
  getClassSessions,
} from "@/services/attendance/attendanceService";
import {
  OFFLINE_QUEUE_EVENT,
  getOfflineAttendanceQueue,
  syncOfflineAttendanceQueue,
  type QueuedAttendanceSession,
} from "@/lib/utils/offlineAttendanceQueue";
import type { AttendanceRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";

export function TeacherAttendanceHistoryView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState<AttendanceRecord | null>(null);
  const [newStatus, setNewStatus] = useState<"present" | "absent">("present");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [queuedSessions, setQueuedSessions] = useState<QueuedAttendanceSession[]>(() =>
    getOfflineAttendanceQueue(uid)
  );
  const [syncingOffline, setSyncingOffline] = useState(false);

  useEffect(() => {
    const refreshQueue = () => setQueuedSessions(getOfflineAttendanceQueue(uid));
    refreshQueue();
    window.addEventListener(OFFLINE_QUEUE_EVENT, refreshQueue);
    return () => window.removeEventListener(OFFLINE_QUEUE_EVENT, refreshQueue);
  }, [uid]);

  const handleManualSync = async () => {
    if (!user) return;
    setSyncingOffline(true);
    try {
      const res = await syncOfflineAttendanceQueue(user);
      if (res.syncedCount > 0) {
        await queryClient.invalidateQueries({ queryKey: ["attendanceRecords"] });
        await queryClient.invalidateQueries({ queryKey: ["attendanceSummaries"] });
        await queryClient.invalidateQueries({ queryKey: ["classSessions"] });
        toast.success(`Synced ${res.syncedCount} offline attendance session(s).`);
      } else if (res.lastError) {
        toast.error(res.lastError);
      } else {
        toast.info("No offline sessions synced (verify internet connectivity).");
      }
    } finally {
      setSyncingOffline(false);
    }
  };

  const { assigned } = useTeacherScope(uid);

  const { data: sessions = [] } = useQuery({
    queryKey: ["classSessions", uid],
    queryFn: () => getClassSessions({ teacherUid: uid }),
    enabled: Boolean(uid),
  });

  const { data: allRecords = [] } = useQuery({
    queryKey: ["attendanceRecords"],
    queryFn: () => getAttendanceRecords(),
  });

  const assignedKeys = new Set(assigned.map((a) => `${a.sectionId}_${a.subjectId}`));
  const scopedRecords = allRecords.filter((r) => assignedKeys.has(`${r.sectionId}_${r.subjectId}`));

  const openCorrection = (rec: AttendanceRecord) => {
    setEditing(rec);
    setNewStatus(rec.status === "present" ? "absent" : "present");
    setReason("");
  };

  const submitCorrection = async () => {
    if (!editing || !user) return;
    if (reason.trim().length < 5) {
      toast.error("Please enter a valid correction reason (minimum 5 characters).");
      return;
    }
    setSaving(true);
    try {
      await correctAttendanceRecord(
        { attendanceId: editing.attendanceId, newStatus, reason: reason.trim() },
        user
      );
      await queryClient.invalidateQueries({ queryKey: ["attendanceRecords"] });
      await queryClient.invalidateQueries({ queryKey: ["attendanceSummaries"] });
      setEditing(null);
      toast.success("Attendance corrected and logged to audit trail.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to correct attendance.");
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<AttendanceRecord>[] = [
    { accessorKey: "date", header: "Date" },
    { accessorKey: "usn", header: "USN" },
    { accessorKey: "studentName", header: "Student" },
    { accessorKey: "subjectId", header: "Subject" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "present" ? "success" : "destructive"}>
          {row.original.status.toUpperCase()}
        </Badge>
      ),
    },
    {
      accessorKey: "correctionReason",
      header: "Audit Note",
      cell: ({ row }) =>
        row.original.correctionReason ? (
          <span className="text-xs text-muted-foreground">{row.original.correctionReason}</span>
        ) : (
          "—"
        ),
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => openCorrection(row.original)}
        >
          <Edit3 className="h-3.5 w-3.5" />
          Correct
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance History & Corrections"
        description={`${sessions.length} recorded class sessions. All corrections preserve old/new status, actor, and reason in Audit Logs.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Attendance" },
        ]}
        actions={
          <Button asChild size="sm">
            <Link to="/teacher/attendance/mark">
              <ClipboardCheck className="h-4 w-4" />
              Mark New Session
            </Link>
          </Button>
        }
      />

      {queuedSessions.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="font-semibold text-foreground">
                {queuedSessions.length} Offline Attendance Session(s) Pending Sync
              </p>
              <p className="text-muted-foreground">
                Saved locally while offline:{" "}
                {queuedSessions
                  .map((q) => `${q.subjectCode} (${q.sectionName}) on ${q.date} ${q.startTime}`)
                  .join(" · ")}. Automatically syncs when internet is connected.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={syncingOffline}
            onClick={handleManualSync}
          >
            <CloudUpload className="h-4 w-4" />
            {syncingOffline ? "Syncing…" : "Sync Now"}
          </Button>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        data={scopedRecords}
        searchPlaceholder="Search by USN, student name, or date…"
        emptyTitle="No attendance records yet"
        emptyDescription="Start by marking attendance for an assigned class session."
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Correct Attendance Record</DialogTitle>
            <DialogDescription>
              {editing?.studentName} ({editing?.usn}) on {editing?.date}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-status">Updated Status</Label>
              <NativeSelect
                id="new-status"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as "present" | "absent")}
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="correction-reason">Mandatory Correction Reason</Label>
              <Textarea
                id="correction-reason"
                placeholder="e.g., Student attended college symposium / marking error corrected"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={submitCorrection} disabled={saving}>
              {saving ? "Saving…" : "Save Correction"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
