"use client";

import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAcademicYears,
  getCourses,
  getDepartments,
  getSections,
  getSemesters,
  provisionUser,
} from "@/services/collegeService";
import { userProvisionSchema } from "@/schemas";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

type FormValues = z.infer<typeof userProvisionSchema>;

export default function AdminNewStudentPage() {
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: academicYears = [] } = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });

  const form = useForm<FormValues>({
    resolver: zodResolver(userProvisionSchema),
    defaultValues: {
      role: "student",
      displayName: "",
      email: "",
      password: "Password@123",
      usn: "",
      departmentId: "dept-cse",
      courseId: "course-be-cse",
      academicYearId: "ay-2026-27",
      semesterId: "sem-5",
      sectionId: "sec-cse-5a",
      admissionYear: 2024,
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    try {
      await provisionUser({ ...values, role: "student" }, user);
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(`Student ${values.displayName} onboarded.`);
      router.push("/admin/students");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add student.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Onboard New Student"
        description="Creates authenticated student account and assigns USN, department, semester, and section."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Students", href: "/admin/students" },
          { label: "New" },
        ]}
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Student Enrollment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input {...form.register("displayName")} />
            </div>
            <div className="space-y-1.5">
              <Label>USN</Label>
              <Input placeholder="4GE24CS012" {...form.register("usn")} />
            </div>
            <div className="space-y-1.5">
              <Label>Institutional Email</Label>
              <Input type="email" {...form.register("email")} />
            </div>
            <div className="space-y-1.5">
              <Label>Temporary Password</Label>
              <Input type="password" {...form.register("password")} />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <NativeSelect {...form.register("departmentId")}>
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Course</Label>
              <NativeSelect {...form.register("courseId")}>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Academic Year</Label>
              <NativeSelect {...form.register("academicYearId")}>
                {academicYears.map((y) => (
                  <option key={y.academicYearId} value={y.academicYearId}>
                    {y.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Semester</Label>
              <NativeSelect {...form.register("semesterId")}>
                {semesters.map((s) => (
                  <option key={s.semesterId} value={s.semesterId}>
                    {s.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Section</Label>
              <NativeSelect {...form.register("sectionId")}>
                {sections.map((sec) => (
                  <option key={sec.sectionId} value={sec.sectionId}>
                    {sec.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Admission Year</Label>
              <Input type="number" {...form.register("admissionYear")} />
            </div>
            <div className="flex gap-2 sm:col-span-2 pt-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Creating…" : "Create Student Account"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

