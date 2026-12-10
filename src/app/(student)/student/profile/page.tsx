"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/AuthContext";
import { getCourses, getDepartments, getSections, getSemesters, getStudentByUid } from "@/services/collegeService";
import { ProfileAndSettingsView } from "@/features/common/ProfileSettingsView";

export default function StudentProfilePage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: student } = useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });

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
      ]
    : [];

  return <ProfileAndSettingsView mode="profile" extraMeta={extraMeta} />;
}

