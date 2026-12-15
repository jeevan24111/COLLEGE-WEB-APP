import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getStudentByUid } from "@/services/collegeService";
import { getBatches } from "@/services/batches/batchService";
import { ProfileAndSettingsView } from "@/features/common/ProfileSettingsView";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function StudentProfileView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: student } = useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });
  const { departments, courses, semesters, sections } = useAcademicReferences();
  const { data: batches = [] } = useQuery({
    queryKey: ["studentBatches", uid, student?.sectionId],
    queryFn: () => getBatches({ sectionId: student!.sectionId, studentUid: uid }),
    enabled: Boolean(student?.sectionId && uid),
  });

  const extraMeta = student
    ? [
        { label: "USN / Registration No.", value: student.usn },
        {
          label: "Department",
          value: departments.find((d) => d.departmentId === student.departmentId)?.name ?? student.departmentId,
        },
        {
          label: "Course",
          value: courses.find((c) => c.courseId === student.courseId)?.name ?? student.courseId,
        },
        {
          label: "Semester & Section",
          value: `${semesters.find((s) => s.semesterId === student.semesterId)?.label ?? student.semesterId} · ${
            sections.find((sec) => sec.sectionId === student.sectionId)?.name ?? student.sectionId
          }`,
        },
        { label: "Admission Year", value: String(student.admissionYear) },
        {
          label: "Assigned Batches",
          value: batches.length > 0 ? batches.map((b) => b.name).join(", ") : "None assigned yet",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <ProfileAndSettingsView mode="profile" extraMeta={extraMeta} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-primary" />
            My Faculty-Assigned Batches &amp; Lab Groups
          </CardTitle>
          <CardDescription>
            Batches created by your faculty mentors for labs, projects, and batch-wise announcements.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You have not been added to any faculty batch yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {batches.map((b) => (
                <div
                  key={b.batchId}
                  className="rounded-xl border border-border/80 bg-background/50 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{b.name}</p>
                    <Badge variant="outline">{b.studentUids.length} members</Badge>
                  </div>
                  {b.description ? (
                    <p className="text-xs text-muted-foreground">{b.description}</p>
                  ) : null}
                  <p className="text-[11px] text-muted-foreground">
                    Mentor: {b.teacherName ?? "Faculty"} · {b.sectionName ?? b.sectionId}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
