import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { BarChart3, Plus, Trash2, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useTeacherScope } from "@/hooks/useCollegeData";
import { getStudents } from "@/services/users/userService";
import { deleteBatch, getBatches, saveBatch } from "@/services/batches/batchService";
import type { StudentBatch, StudentRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState } from "@/components/common/ErrorState";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TeacherStudentAnalyticsModal } from "@/features/teachers/TeacherStudentAnalyticsModal";

export function TeacherSectionRosterView() {
  const params = useParams<{ sectionId: string }>();
  const sectionId = params.sectionId ?? "";
  const { user, collegeSettings } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();
  const { assigned, isLoading: loadingAssigned } = useTeacherScope(uid);

  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<StudentBatch | null>(null);
  const [batchName, setBatchName] = useState("");
  const [batchDesc, setBatchDesc] = useState("");
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [savingBatch, setSavingBatch] = useState(false);

  const isAuthorizedSection = assigned.some((a) => a.sectionId === sectionId);
  const sectionName = assigned.find((a) => a.sectionId === sectionId)?.sectionName ?? sectionId;

  const { data: students = [] } = useQuery({
    queryKey: ["students", sectionId],
    queryFn: () => getStudents({ sectionId }),
    enabled: isAuthorizedSection,
  });

  const { data: batches = [] } = useQuery({
    queryKey: ["sectionBatches", sectionId],
    queryFn: () => getBatches({ sectionId }),
    enabled: isAuthorizedSection,
  });

  if (!loadingAssigned && !isAuthorizedSection) {
    return (
      <ErrorState
        title="Unauthorized Section Access"
        message="You are not assigned to teach any subject in this section."
      />
    );
  }

  const openCreateBatch = () => {
    setEditingBatch(null);
    setBatchName("");
    setBatchDesc("");
    setSelectedUids([]);
    setBatchDialogOpen(true);
  };

  const openEditBatch = (b: StudentBatch) => {
    setEditingBatch(b);
    setBatchName(b.name);
    setBatchDesc(b.description);
    setSelectedUids(b.studentUids);
    setBatchDialogOpen(true);
  };

  const toggleStudentInBatch = (studentUid: string) => {
    setSelectedUids((prev) =>
      prev.includes(studentUid) ? prev.filter((id) => id !== studentUid) : [...prev, studentUid]
    );
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (batchName.trim().length < 2 || selectedUids.length === 0) {
      toast.error("Enter a batch name and select at least 1 student.");
      return;
    }
    setSavingBatch(true);
    try {
      const selectedStudents = students.filter((s) => selectedUids.includes(s.uid));
      await saveBatch(
        {
          batchId: editingBatch?.batchId,
          name: batchName.trim(),
          description: batchDesc.trim(),
          sectionId,
          sectionName,
          studentIds: selectedStudents.map((s) => s.studentId),
          studentUids: selectedStudents.map((s) => s.uid),
        },
        user
      );
      await queryClient.invalidateQueries({ queryKey: ["sectionBatches", sectionId] });
      await queryClient.invalidateQueries({ queryKey: ["teacherBatches"] });
      toast.success(`Batch "${batchName.trim()}" saved (${selectedStudents.length} students).`);
      setBatchDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save batch.");
    } finally {
      setSavingBatch(false);
    }
  };

  const handleDeleteBatch = async (b: StudentBatch) => {
    try {
      await deleteBatch(b.batchId);
      await queryClient.invalidateQueries({ queryKey: ["sectionBatches", sectionId] });
      await queryClient.invalidateQueries({ queryKey: ["teacherBatches"] });
      toast.success(`Batch "${b.name}" deleted.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete batch.");
    }
  };

  const columns: ColumnDef<StudentRecord>[] = [
    { accessorKey: "usn", header: "USN" },
    {
      accessorKey: "displayName",
      header: "Student Name",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setSelectedStudent(row.original)}
          className="text-left font-semibold text-primary hover:underline"
        >
          {row.original.displayName}
        </button>
      ),
    },
    { accessorKey: "email", header: "Email" },
    {
      id: "batches",
      header: "Batches",
      cell: ({ row }) => {
        const stuBatches = batches.filter((b) => b.studentUids.includes(row.original.uid));
        return stuBatches.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {stuBatches.map((b) => (
              <Badge key={b.batchId} variant="outline" className="text-[11px]">
                {b.name}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        );
      },
    },
    {
      id: "analytics",
      header: "Attendance & Results",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setSelectedStudent(row.original)}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          View Details &amp; Graph
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={sectionName}
        description="Click any student to inspect attendance graphs and published exam results, or organize student batches."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "My Classes", href: "/teacher/classes" },
          { label: sectionName },
        ]}
        actions={
          <Button type="button" size="sm" onClick={openCreateBatch}>
            <Plus className="h-4 w-4" />
            Create Student Batch
          </Button>
        }
      />

      {/* Section Batches Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-primary" />
            Section Batches ({batches.length})
          </CardTitle>
          <CardDescription>
            Group students into lab, tutorial, or mentor batches for batch-wise messaging and student visibility.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No batches created in {sectionName} yet. Click &ldquo;Create Student Batch&rdquo; above to split students into batches.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {batches.map((b) => (
                <div key={b.batchId} className="rounded-xl border bg-background/50 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{b.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.studentUids.length} student(s) · {b.teacherName ?? "Faculty"}
                      </p>
                    </div>
                    <Badge variant="outline">{b.studentUids.length}</Badge>
                  </div>
                  {b.description ? (
                    <p className="text-xs text-muted-foreground">{b.description}</p>
                  ) : null}
                  <div className="flex gap-2 pt-1">
                    <Button type="button" size="sm" variant="outline" onClick={() => openEditBatch(b)}>
                      Edit
                    </Button>
                    {b.teacherUid === uid ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteBatch(b)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={students}
        searchPlaceholder="Search by USN or student name…"
        emptyTitle="No students enrolled"
        emptyDescription="No student records found in this section."
      />

      <TeacherStudentAnalyticsModal
        student={selectedStudent}
        open={Boolean(selectedStudent)}
        onOpenChange={(open) => !open && setSelectedStudent(null)}
        threshold={collegeSettings.attendanceThreshold}
      />

      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBatch ? "Edit Student Batch" : "Create Student Batch"}</DialogTitle>
            <DialogDescription>
              Select students in {sectionName} to assign to this batch. Students will also see their assigned batch details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveBatch} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="batch-name">Batch Name</Label>
              <Input
                id="batch-name"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g., Lab Batch B1 / Mentor Group 2"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="batch-desc">Description / Schedule Note (Optional)</Label>
              <Input
                id="batch-desc"
                value={batchDesc}
                onChange={(e) => setBatchDesc(e.target.value)}
                placeholder="e.g., DBMS Lab Wednesday 2:00 PM"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select Students ({selectedUids.length}/{students.length})</Label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="text-xs text-primary hover:underline"
                    onClick={() => setSelectedUids(students.map((s) => s.uid))}
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:underline"
                    onClick={() => setSelectedUids([])}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border p-2.5">
                {students.map((stu) => {
                  const checked = selectedUids.includes(stu.uid);
                  return (
                    <label
                      key={stu.uid}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-muted/60"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudentInBatch(stu.uid)}
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="font-medium">{stu.displayName}</span>
                      </span>
                      <span className="font-mono text-muted-foreground">{stu.usn}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setBatchDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingBatch}>
                {savingBatch ? "Saving Batch…" : "Save Batch"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
