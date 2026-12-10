"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, GraduationCap } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { getTeacherAssignments } from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function TeacherClassesPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: assigned = [] } = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });

  const sectionsMap = new Map<string, { sectionId: string; sectionName: string; subjects: string[] }>();
  for (const a of assigned) {
    const existing = sectionsMap.get(a.sectionId);
    const label = `${a.subjectCode} (${a.subjectName})`;
    if (existing) {
      existing.subjects.push(label);
    } else {
      sectionsMap.set(a.sectionId, {
        sectionId: a.sectionId,
        sectionName: a.sectionName ?? a.sectionId,
        subjects: [label],
      });
    }
  }
  const sections = Array.from(sectionsMap.values());

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Classes"
        description="View student rosters for your assigned class sections."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "My Classes" },
        ]}
      />

      {sections.length === 0 ? (
        <EmptyState
          title="No assigned sections"
          description="You do not have any class sections assigned yet."
          icon={GraduationCap}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sections.map((sec) => (
            <Card key={sec.sectionId}>
              <CardHeader>
                <CardTitle>{sec.sectionName}</CardTitle>
                <CardDescription>Subjects: {sec.subjects.join(", ")}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/teacher/classes/${sec.sectionId}`}>
                    Open Student Roster
                    <ArrowRight className="h-4 w-4" />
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

