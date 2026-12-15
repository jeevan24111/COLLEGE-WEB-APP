"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAcademicYears,
  getCourses,
  getDepartments,
  getSections,
  getSemesters,
  getSubjects,
} from "@/services/academics/academicService";
import {
  getStudentByUid,
  getTeacherAssignments,
  getTeacherByUid,
} from "@/services/users/userService";

const REF_STALE_MS = 2 * 60 * 1000;

export function useAcademicReferences() {
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: getDepartments, staleTime: REF_STALE_MS });
  const coursesQuery = useQuery({ queryKey: ["courses"], queryFn: getCourses, staleTime: REF_STALE_MS });
  const academicYearsQuery = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears, staleTime: REF_STALE_MS });
  const semestersQuery = useQuery({ queryKey: ["semesters"], queryFn: getSemesters, staleTime: REF_STALE_MS });
  const sectionsQuery = useQuery({ queryKey: ["sections"], queryFn: getSections, staleTime: REF_STALE_MS });
  const subjectsQuery = useQuery({ queryKey: ["subjects"], queryFn: getSubjects, staleTime: REF_STALE_MS });

  return {
    departments: departmentsQuery.data ?? [],
    courses: coursesQuery.data ?? [],
    academicYears: academicYearsQuery.data ?? [],
    semesters: semestersQuery.data ?? [],
    sections: sectionsQuery.data ?? [],
    subjects: subjectsQuery.data ?? [],
    isLoading:
      departmentsQuery.isLoading ||
      coursesQuery.isLoading ||
      semestersQuery.isLoading ||
      sectionsQuery.isLoading,
  };
}

export function useStudentProfile(uid: string) {
  return useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });
}

export function useTeacherScope(uid: string) {
  const teacherQuery = useQuery({
    queryKey: ["teacher", uid],
    queryFn: () => getTeacherByUid(uid),
    enabled: Boolean(uid),
  });
  const assignmentsQuery = useQuery({
    queryKey: ["teacherAssignments", uid],
    queryFn: () => getTeacherAssignments(uid),
    enabled: Boolean(uid),
  });
  return {
    teacher: teacherQuery.data ?? null,
    assigned: assignmentsQuery.data ?? [],
    isLoading: teacherQuery.isLoading || assignmentsQuery.isLoading,
  };
}
