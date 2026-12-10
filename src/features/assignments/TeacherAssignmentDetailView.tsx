"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAssignments,
  getSubmissions,
  reviewSubmission,
} from "@/services/assignments/assignmentService";
import type { AssignmentSubmission } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function TeacherAssignmentDetailView() {
  const params = useParams<{ assignmentId: string }>();
  const assignmentId = params.assignmentId;
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [reviewing, setReviewing] = useState<AssignmentSubmission | null>(null);
  const [marks, setMarks] = useState<string>("0");
  const [feedback, setFeedback] = useState("");
  const [release, setRelease] = useState(true);

  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments", "teacher", user?.uid],
    queryFn: () => getAssignments({ teacherUid: user!.uid }),
    enabled: Boolean(user?.uid),
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ["submissions", assignmentId],
    queryFn: () => getSubmissions({ assignmentId }),
    enabled: Boolean(assignmentId),
  });

  const assignment = assignments.find((a) => a.assignmentId === assignmentId);

  if (!assignment) {
    return (
      <ErrorState
        title="Assignment not found"
        message="You can only view assignments that belong to your teaching scope."
      />
    );
  }

  const openReview = (sub: AssignmentSubmission) => {
    setReviewing(sub);
    setMarks(String(sub.marks ?? 0));
    setFeedback(sub.feedback ?? "");
    setRelease(sub.marksReleased ?? true);
  };

  const handleSaveReview = async () => {
    if (!reviewing || !user) return;
    try {
      await reviewSubmission(
        reviewing.submissionId,
        {
          marks: Number(marks),
          feedback,
          marksReleased: release,
        },
        user
      );
      await queryClient.invalidateQueries({ queryKey: ["submissions"] });
      setReviewing(null);
      toast.success("Submission reviewed and saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save review.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={assignment.title}
        description={`${assignment.subjectCode} · ${assignment.sectionName} · Due ${assignment.dueDate}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Assignments", href: "/teacher/assignments" },
          { label: "Submissions" },
        ]}
      />

      {submissions.length === 0 ? (
        <EmptyState
          title="No submissions received yet"
          description="Student submissions will appear here once submitted."
        />
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => (
            <Card key={sub.submissionId}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      {sub.studentName} ({sub.usn})
                    </CardTitle>
                    <CardDescription>Submitted {sub.submittedAt.slice(0, 10)}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={sub.status === "reviewed" ? "success" : "default"}>
                      {sub.status.toUpperCase()}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={() => openReview(sub)}>
                      Evaluate & Grade
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>{sub.textResponse}</p>
                {sub.status === "reviewed" ? (
                  <p className="text-xs text-muted-foreground">
                    Marks: <strong>{sub.marks ?? "—"}</strong> / {assignment.maxMarks ?? 20} (
                    {sub.marksReleased ? "Released" : "Hidden"}) · Feedback: {sub.feedback}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(reviewing)} onOpenChange={(o) => !o && setReviewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Grade Submission — {reviewing?.studentName} ({reviewing?.usn})
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="marks">Marks (Max {assignment.maxMarks ?? 20})</Label>
              <Input
                id="marks"
                type="number"
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="feedback">Feedback</Label>
              <Textarea
                id="feedback"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-sm font-medium">Release marks & feedback to student</span>
              <Switch checked={release} onCheckedChange={setRelease} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveReview}>Save Evaluation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
