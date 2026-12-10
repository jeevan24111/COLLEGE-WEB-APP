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

export function useAcademicReferences() {
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const coursesQuery = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const academicYearsQuery = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });
  const semestersQuery = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const sectionsQuery = useQuery({ queryKey: ["sections"], queryFn: getSections });
  const subjectsQuery = useQuery({ queryKey: ["subjects"], queryFn: getSubjects });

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
