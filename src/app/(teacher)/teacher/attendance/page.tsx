"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { ClipboardCheck, Edit3 } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import {
  correctAttendanceRecord,
  getAttendanceRecords,
  getClassSessions,
  getTeacherAssignments,
} from "@/services/collegeService";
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

export default function TeacherAttendanceHistoryPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState<AttendanceRecord | null>(null);
  const [newStatus, setNewStatus] = useState<"present" | "absent">("present");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: assigned = [] } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });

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
            <Link href="/teacher/attendance/mark">
              <ClipboardCheck className="h-4 w-4" />
              Mark New Session
            </Link>
          </Button>
        }
      />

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

