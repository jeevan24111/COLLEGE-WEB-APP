"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  archiveNotice,
  createNotice,
  getDepartments,
  getNotices,
  getSections,
} from "@/services/collegeService";
import type { Notice } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";

export default function AdminNoticesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: notices = [] } = useQuery({ queryKey: ["notices"], queryFn: getNotices });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Notice["category"]>("general");
  const [targetType, setTargetType] = useState<Notice["targetType"]>("college");
  const [targetId, setTargetId] = useState("");

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || title.trim().length < 3 || description.trim().length < 10) {
      toast.error("Provide a valid title and notice content.");
      return;
    }
    await createNotice(
      {
        title: title.trim(),
        description: description.trim(),
        category,
        targetType,
        targetIds: targetType === "college" ? [] : targetId ? [targetId] : [],
      },
      user
    );
    setTitle("");
    setDescription("");
    await queryClient.invalidateQueries({ queryKey: ["notices"] });
    toast.success("Notice published and targeted notifications queued.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notice Management"
        description="Publish college-wide or department/section-targeted official circulars."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Notices" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Publish Official Notice</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-3">
              <div className="space-y-1">
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <NativeSelect value={category} onChange={(e) => setCategory(e.target.value as Notice["category"])}>
                    <option value="general">General</option>
                    <option value="academic">Academic</option>
                    <option value="exam">Exam</option>
                    <option value="urgent">Urgent</option>
                    <option value="event">Event</option>
                  </NativeSelect>
                </div>
                <div className="space-y-1">
                  <Label>Audience</Label>
                  <NativeSelect value={targetType} onChange={(e) => setTargetType(e.target.value as Notice["targetType"])}>
                    <option value="college">Whole College</option>
                    <option value="department">Department</option>
                    <option value="section">Section</option>
                  </NativeSelect>
                </div>
              </div>
              {targetType === "department" ? (
                <div className="space-y-1">
                  <Label>Department</Label>
                  <NativeSelect value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                    <option value="">Select department…</option>
                    {departments.map((d) => (
                      <option key={d.departmentId} value={d.departmentId}>{d.name}</option>
                    ))}
                  </NativeSelect>
                </div>
              ) : null}
              {targetType === "section" ? (
                <div className="space-y-1">
                  <Label>Section</Label>
                  <NativeSelect value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                    <option value="">Select section…</option>
                    {sections.map((s) => (
                      <option key={s.sectionId} value={s.sectionId}>{s.name}</option>
                    ))}
                  </NativeSelect>
                </div>
              ) : null}
              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Publish Notice</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {notices.map((n) => (
            <Card key={n.noticeId}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={n.category === "urgent" ? "destructive" : "secondary"}>
                      {n.category}
                    </Badge>
                    <Badge variant="outline">{n.targetType}</Badge>
                    <Badge variant={n.status === "published" ? "success" : "secondary"}>
                      {n.status}
                    </Badge>
                  </div>
                  {n.status === "published" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await archiveNotice(n.noticeId);
                        await queryClient.invalidateQueries({ queryKey: ["notices"] });
                        toast.success("Notice archived.");
                      }}
                    >
                      Archive
                    </Button>
                  ) : null}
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

