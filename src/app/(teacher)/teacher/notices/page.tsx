"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { createNotice, getNotices, getTeacherAssignments } from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";

export default function TeacherNoticesPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();

  const { data: assigned = [] } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });
  const { data: notices = [] } = useQuery({ queryKey: ["notices"], queryFn: getNotices });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetSectionId, setTargetSectionId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const uniqueSections = Array.from(
    new Map(assigned.map((a) => [a.sectionId, a.sectionName ?? a.sectionId])).entries()
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const section = targetSectionId || uniqueSections[0]?.[0];
    if (!section || title.trim().length < 3 || description.trim().length < 10) {
      toast.error("Select a section and enter a title (min 3 chars) & description (min 10 chars).");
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
          targetIds: [section],
        },
        user
      );
      setTitle("");
      setDescription("");
      await queryClient.invalidateQueries({ queryKey: ["notices"] });
      toast.success("Class announcement published to section students.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish notice.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Announcements & Notices"
        description="Publish class updates within your assigned sections."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Notices" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4 text-primary" />
              Post Class Update
            </CardTitle>
            <CardDescription>Notifies students in the selected section</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-3">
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
              <div className="space-y-1.5">
                <Label htmlFor="notice-title">Title</Label>
                <Input
                  id="notice-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Lab schedule / Extra class update"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notice-desc">Details</Label>
                <Textarea
                  id="notice-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting || uniqueSections.length === 0}>
                {submitting ? "Publishing…" : "Publish Announcement"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {notices.map((n) => (
            <Card key={n.noticeId}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{n.category}</Badge>
                    <Badge variant="outline">{n.targetType}</Badge>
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

