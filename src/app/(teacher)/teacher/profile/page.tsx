"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/AuthContext";
import { getDepartments, getTeacherByUid } from "@/services/collegeService";
import { ProfileAndSettingsView } from "@/features/common/ProfileSettingsView";

export default function TeacherProfilePage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: teacher } = useQuery({
    queryKey: ["teacher", uid],
    queryFn: () => getTeacherByUid(uid),
    enabled: Boolean(uid),
  });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });

  const extraMeta = teacher
    ? [
        { label: "Employee ID", value: teacher.employeeId },
        {
          label: "Department",
          value: departments.find((d) => d.departmentId === teacher.departmentId)?.name ?? teacher.departmentId,
        },
        { label: "Assigned Subjects Count", value: String(teacher.assignedSubjectIds.length) },
      ]
    : [];

  return <ProfileAndSettingsView mode="profile" extraMeta={extraMeta} />;
}

