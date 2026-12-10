"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Plus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { getAssignments, getSubmissions } from "@/services/assignments/assignmentService";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function TeacherAssignmentsView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments", "teacher", uid],
    queryFn: () => getAssignments({ teacherUid: uid }),
    enabled: Boolean(uid),
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => getSubmissions(),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments Management"
        description="Create coursework for assigned classes and review student submissions."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Assignments" },
        ]}
        actions={
          <Button asChild size="sm">
            <Link href="/teacher/assignments/new">
              <Plus className="h-4 w-4" />
              Create Assignment
            </Link>
          </Button>
        }
      />

      {assignments.length === 0 ? (
        <EmptyState
          title="No assignments posted"
          description="Create your first assignment for an assigned section."
          action={
            <Button asChild size="sm">
              <Link href="/teacher/assignments/new">Create Assignment</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((asg) => {
            const subCount = submissions.filter((s) => s.assignmentId === asg.assignmentId).length;
            return (
              <Card key={asg.assignmentId}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">{asg.subjectCode}</Badge>
                    <Badge variant="secondary">{subCount} submission(s)</Badge>
                  </div>
                  <CardTitle className="mt-1 text-base">{asg.title}</CardTitle>
                  <CardDescription>
                    {asg.sectionName} · Due {asg.dueDate}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/teacher/assignments/${asg.assignmentId}`}>
                      Review Submissions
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
