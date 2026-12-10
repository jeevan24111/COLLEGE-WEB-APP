"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ClipboardList } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { getAssignments, getStudentByUid, getSubmissions } from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function StudentAssignmentsPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: student } = useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ["assignments", student?.sectionId],
    queryFn: () => getAssignments({ sectionId: student!.sectionId }),
    enabled: Boolean(student?.sectionId),
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ["submissions", uid],
    queryFn: () => getSubmissions({ studentUid: uid }),
    enabled: Boolean(uid),
  });

  const submissionMap = new Map(submissions.map((s) => [s.assignmentId, s]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Track issued coursework, deadlines, submission statuses, and faculty feedback."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Assignments" },
        ]}
      />

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : assignments.length === 0 ? (
        <EmptyState
          title="No assignments assigned"
          description="Assignments posted by your subject faculty will appear here."
          icon={ClipboardList}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((asg) => {
            const sub = submissionMap.get(asg.assignmentId);
            const status = sub?.status ?? "pending";
            return (
              <Card key={asg.assignmentId} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">{asg.subjectCode ?? asg.subjectId}</Badge>
                    <Badge
                      variant={
                        status === "reviewed"
                          ? "success"
                          : status === "submitted"
                          ? "default"
                          : status === "late"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {status.toUpperCase()}
                    </Badge>
                  </div>
                  <CardTitle className="mt-1 text-base">{asg.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{asg.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Faculty: {asg.teacherName ?? "Assigned Faculty"}</span>
                    <span>Due: {asg.dueDate}</span>
                  </div>
                  {sub?.marksReleased && sub.marks !== null && sub.marks !== undefined ? (
                    <p className="text-xs font-semibold text-success">
                      Marks Released: {sub.marks} / {asg.maxMarks ?? 20}
                    </p>
                  ) : null}
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link href={`/student/assignments/${asg.assignmentId}`}>
                      {sub ? "View Submission & Feedback" : "Open & Submit"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

