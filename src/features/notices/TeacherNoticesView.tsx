import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useTeacherScope } from "@/hooks/useCollegeData";
import { createNotice, getNotices } from "@/services/notices/noticeService";
import { getBatches } from "@/services/batches/batchService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";

export function TeacherNoticesView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();

  const { assigned } = useTeacherScope(uid);
  const { data: notices = [] } = useQuery({ queryKey: ["notices"], queryFn: getNotices });
  const { data: batches = [] } = useQuery({
    queryKey: ["teacherBatches", uid],
    queryFn: () => getBatches({ teacherUid: uid }),
    enabled: Boolean(uid),
  });

  const [targetScope, setTargetScope] = useState<"all" | "section" | "batch">("section");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetSectionId, setTargetSectionId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const uniqueSections = Array.from(
    new Map(assigned.map((a) => [a.sectionId, a.sectionName ?? a.sectionId])).entries()
  );

  const activeBatch = batches.find((b) => b.batchId === selectedBatchId) ?? batches[0] ?? null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (title.trim().length < 3 || description.trim().length < 10) {
      toast.error("Enter a title (min 3 chars) and message details (min 10 chars).");
      return;
    }

    let targetIds: string[] = [];
    if (targetScope === "all") {
      targetIds = uniqueSections.map(([id]) => id);
    } else if (targetScope === "batch") {
      if (!activeBatch) {
        toast.error("Create a student batch in My Classes first before sending a batch-wise update.");
        return;
      }
      targetIds = [activeBatch.sectionId, `batch:${activeBatch.batchId}`];
    } else {
      const section = targetSectionId || uniqueSections[0]?.[0];
      if (section) targetIds = [section];
    }

    if (targetIds.length === 0) {
      toast.error("No assigned classes available for this announcement.");
      return;
    }

    setSubmitting(true);
    try {
      await createNotice(
        {
          title: title.trim(),
          description: description.trim(),
          category: "academic",
          targetType: "section",
          targetIds,
        },
        user
      );
      setTitle("");
      setDescription("");
      await queryClient.invalidateQueries({ queryKey: ["notices"] });
      toast.success(
        targetScope === "batch"
          ? `Update sent to batch "${activeBatch?.name}".`
          : targetScope === "all"
          ? "Update sent to all assigned classes."
          : "Class announcement published to section students."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish notice.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Updates & Batch Messaging"
        description="Send announcements to all your assigned classes, a specific section, or individual student batches."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Notices" },
        ]}
        actions={
          <Button asChild size="sm" variant="outline">
            <Link to="/teacher/classes">
              <Users className="h-4 w-4" />
              Manage Student Batches
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4 text-primary" />
              Send Student Update
            </CardTitle>
            <CardDescription>Choose All Classes, Section, or Batch-Wise</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="scope-select">Audience Option</Label>
                <NativeSelect
                  id="scope-select"
                  value={targetScope}
                  onChange={(e) => setTargetScope(e.target.value as typeof targetScope)}
                >
                  <option value="section">Specific Assigned Section</option>
                  <option value="batch">Batch-Wise (Select Batch)</option>
                  <option value="all">All Assigned Classes ({uniqueSections.length})</option>
                </NativeSelect>
              </div>

              {targetScope === "section" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="section-target">Target Assigned Section</Label>
                  <NativeSelect
                    id="section-target"
                    value={targetSectionId || uniqueSections[0]?.[0] || ""}
                    onChange={(e) => setTargetSectionId(e.target.value)}
                  >
                    {uniqueSections.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              ) : null}

              {targetScope === "batch" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="batch-target">Select Student Batch</Label>
                  {batches.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                      No batches created yet. Open{" "}
                      <Link to="/teacher/classes" className="text-primary underline">
                        My Classes
                      </Link>{" "}
                      to create batches.
                    </div>
                  ) : (
                    <NativeSelect
                      id="batch-target"
                      value={activeBatch?.batchId ?? ""}
                      onChange={(e) => setSelectedBatchId(e.target.value)}
                    >
                      {batches.map((b) => (
                        <option key={b.batchId} value={b.batchId}>
                          {b.name} ({b.studentUids.length} students · {b.sectionName ?? b.sectionId})
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="notice-title">Title</Label>
                <Input
                  id="notice-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Lab schedule / Batch instruction"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notice-desc">Message Details</Label>
                <Textarea
                  id="notice-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={
                  submitting ||
                  uniqueSections.length === 0 ||
                  (targetScope === "batch" && !activeBatch)
                }
              >
                {submitting ? "Sending…" : "Send Update"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {notices.map((n) => (
            <Card key={n.noticeId}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{n.category}</Badge>
                    <Badge variant="outline">
                      {n.targetIds.some((id) => id.startsWith("batch:"))
                        ? "Batch-Wise"
                        : n.targetIds.length > 1
                        ? "All Assigned Classes"
                        : n.targetType}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">{n.publishedAt.slice(0, 10)}</span>
                </div>
                <CardTitle className="mt-1 text-base">{n.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{n.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
