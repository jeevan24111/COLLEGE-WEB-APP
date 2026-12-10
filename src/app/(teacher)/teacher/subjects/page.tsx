"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ClipboardCheck, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { getTeacherAssignments } from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function TeacherSubjectsPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: assigned = [], isLoading } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Subjects"
        description="Subjects and class sections explicitly assigned to your faculty profile."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Assigned Subjects" },
        ]}
      />

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : assigned.length === 0 ? (
        <EmptyState
          title="No subjects assigned"
          description="Contact the department administrator to assign subjects and sections."
          icon={BookOpen}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assigned.map((a) => (
            <Card key={a.assignmentId}>
              <CardHeader>
                <CardTitle className="text-base">
                  {a.subjectCode} — {a.subjectName}
                </CardTitle>
                <CardDescription>Section: {a.sectionName}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link href={`/teacher/attendance/mark?sectionId=${a.sectionId}&subjectId=${a.subjectId}`}>
                    <ClipboardCheck className="h-4 w-4" />
                    Mark Attendance
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/teacher/classes/${a.sectionId}`}>
                    <Users className="h-4 w-4" />
                    Class Roster
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

