"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, FileText } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useStudentProfile } from "@/hooks/useCollegeData";
import {
  getAssignments,
  getSubmissions,
  submitAssignment,
} from "@/services/assignments/assignmentService";
import { uploadAttachment } from "@/services/shared/helpers";
import { submissionSchema } from "@/lib/validation/schemas";
import { PageHeader } from "@/components/common/PageHeader";
import { FileUploader } from "@/components/common/FileUploader";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type SubmissionValues = z.infer<typeof submissionSchema>;

export function StudentAssignmentDetailView() {
  const params = useParams<{ assignmentId: string }>();
  const assignmentId = params.assignmentId;
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);

  const { data: student } = useStudentProfile(uid);

  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments", student?.sectionId],
    queryFn: () => getAssignments({ sectionId: student!.sectionId }),
    enabled: Boolean(student?.sectionId),
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ["submissions", uid, assignmentId],
    queryFn: () => getSubmissions({ assignmentId, studentUid: uid }),
    enabled: Boolean(uid && assignmentId),
  });

  const assignment = assignments.find((a) => a.assignmentId === assignmentId);
  const existingSub = submissions[0];

  const form = useForm<SubmissionValues>({
    resolver: zodResolver(submissionSchema),
    values: {
      textResponse: existingSub?.textResponse ?? "",
    },
  });

  if (!assignment) {
    return (
      <ErrorState
        title="Assignment not found"
        message="This assignment may belong to another section or has been archived."
      />
    );
  }

  const onSubmit = async (values: SubmissionValues) => {
    if (!student) return;
    try {
      const uploadedRefs = await Promise.all(
        files.map((file) =>
          uploadAttachment(`assignments/${assignmentId}/submissions/${uid}/${file.name}`, file)
        )
      );
      await submitAssignment({
        assignment,
        student,
        textResponse: values.textResponse,
        fileRefs: [...(existingSub?.fileRefs ?? []), ...uploadedRefs],
      });
      setFiles([]);
      await queryClient.invalidateQueries({ queryKey: ["submissions"] });
      toast.success("Assignment submission recorded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={assignment.title}
        description={`${assignment.subjectCode ?? ""} ${assignment.subjectName ?? ""} · Due ${assignment.dueDate}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Assignments", href: "/student/assignments" },
          { label: assignment.title },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Instructions & Reference Materials</CardTitle>
              <Badge variant="outline">Max Marks: {assignment.maxMarks ?? 20}</Badge>
            </div>
            <CardDescription>
              Issued {assignment.issueDate} by {assignment.teacherName ?? "Faculty"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-line text-sm leading-relaxed">{assignment.description}</p>
            {assignment.attachmentRefs.length > 0 ? (
              <div className="space-y-1.5 border-t pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Reference Files
                </p>
                {assignment.attachmentRefs.map((att, idx) => (
                  <a
                    key={idx}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-medium text-primary hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {att.name}
                  </a>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submission Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={existingSub ? "success" : "warning"}>
                {existingSub?.status.toUpperCase() ?? "PENDING"}
              </Badge>
            </div>
            {existingSub ? (
              <div className="space-y-2 border-t pt-3">
                <p className="flex items-center gap-1.5 text-xs text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Submitted on {existingSub.submittedAt.slice(0, 10)}
                </p>
                {existingSub.marksReleased ? (
                  <div className="rounded-md border bg-muted/40 p-3 space-y-1">
                    <p className="text-xs font-semibold">
                      Score: {existingSub.marks ?? "—"} / {assignment.maxMarks ?? 20}
                    </p>
                    {existingSub.feedback ? (
                      <p className="text-xs text-muted-foreground">{existingSub.feedback}</p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Marks and feedback will appear here once released by your faculty.
                  </p>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {assignment.allowSubmission ? (
        <Card>
          <CardHeader>
            <CardTitle>{existingSub ? "Update Submission" : "Submit Work"}</CardTitle>
            <CardDescription>
              Provide your solution summary, repository/document link, and optional file attachments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="textResponse">Submission Notes / URL</Label>
                <Textarea
                  id="textResponse"
                  rows={4}
                  placeholder="Describe your solution or paste a shared document link…"
                  {...form.register("textResponse")}
                />
                {form.formState.errors.textResponse ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.textResponse.message}
                  </p>
                ) : null}
              </div>

              <FileUploader files={files} onFilesChange={setFiles} />

              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Submitting…" : "Submit Assignment"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
