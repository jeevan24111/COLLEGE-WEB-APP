"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  createAssignment,
  getTeacherAssignments,
  uploadAttachment,
} from "@/services/collegeService";
import { assignmentSchema } from "@/schemas";
import { PageHeader } from "@/components/common/PageHeader";
import { FileUploader } from "@/components/common/FileUploader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type FormValues = z.infer<typeof assignmentSchema>;

export default function NewAssignmentPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const router = useRouter();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);

  const { data: assigned = [] } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      subjectId: assigned[0]?.subjectId ?? "",
      sectionId: assigned[0]?.sectionId ?? "",
      semesterId: assigned[0]?.semesterId ?? "sem-5",
      title: "",
      description: "",
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      maxMarks: 20,
      allowSubmission: true,
    },
  });

  const handleAssignmentScopeChange = (assignmentId: string) => {
    const match = assigned.find((a) => a.assignmentId === assignmentId);
    if (!match) return;
    form.setValue("subjectId", match.subjectId);
    form.setValue("sectionId", match.sectionId);
    form.setValue("semesterId", match.semesterId);
  };

  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    const match = assigned.find(
      (a) => a.subjectId === values.subjectId && a.sectionId === values.sectionId
    );
    if (!match) {
      toast.error("You can only create assignments for your assigned subjects and sections.");
      return;
    }

    try {
      const attachmentRefs = await Promise.all(
        files.map((f) => uploadAttachment(`assignments/materials/${Date.now()}_${f.name}`, f))
      );

      await createAssignment(
        {
          subjectId: values.subjectId,
          subjectCode: match.subjectCode,
          subjectName: match.subjectName,
          sectionId: values.sectionId,
          sectionName: match.sectionName,
          semesterId: match.semesterId,
          title: values.title,
          description: values.description,
          issueDate: values.issueDate,
          dueDate: values.dueDate,
          maxMarks: values.maxMarks,
          allowSubmission: values.allowSubmission,
          attachmentRefs,
        },
        user
      );

      await queryClient.invalidateQueries({ queryKey: ["assignments"] });
      toast.success("Assignment created and students notified.");
      router.push("/teacher/assignments");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create assignment.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Assignment"
        description="Restricted to subjects and sections assigned to you."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Assignments", href: "/teacher/assignments" },
          { label: "New" },
        ]}
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Assignment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="scope-select">Subject & Section</Label>
              <NativeSelect
                id="scope-select"
                onChange={(e) => handleAssignmentScopeChange(e.target.value)}
                defaultValue={assigned[0]?.assignmentId ?? ""}
              >
                <option value="">Select assigned subject & section…</option>
                {assigned.map((a) => (
                  <option key={a.assignmentId} value={a.assignmentId}>
                    {a.subjectCode} — {a.subjectName} ({a.sectionName})
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" placeholder="e.g., Module 3 Problem Set" {...form.register("title")} />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Instructions</Label>
              <Textarea id="description" rows={4} {...form.register("description")} />
              {form.formState.errors.description ? (
                <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="issueDate">Issue Date</Label>
                <Input id="issueDate" type="date" {...form.register("issueDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dueDate">Due Date</Label>
                <Input id="dueDate" type="date" {...form.register("dueDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxMarks">Max Marks</Label>
                <Input id="maxMarks" type="number" {...form.register("maxMarks")} />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">Allow Online Student Submissions</p>
                <p className="text-xs text-muted-foreground">Students can submit files and notes</p>
              </div>
              <Switch
                checked={form.watch("allowSubmission")}
                onCheckedChange={(v) => form.setValue("allowSubmission", v)}
              />
            </div>

            <FileUploader files={files} onFilesChange={setFiles} />

            <div className="flex gap-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Publishing…" : "Publish Assignment"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

