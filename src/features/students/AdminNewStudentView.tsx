import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { provisionUser } from "@/services/users/userService";
import { userProvisionSchema } from "@/lib/validation/schemas";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

type FormValues = z.infer<typeof userProvisionSchema>;

export function AdminNewStudentView() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const { departments, courses, academicYears, semesters, sections } = useAcademicReferences();

  const form = useForm<FormValues>({
    resolver: zodResolver(userProvisionSchema),
    defaultValues: {
      role: "student",
      displayName: "",
      email: "",
      password: "Password@123",
      phone: "",
      usn: "",
      departmentId: "dept-cse",
      courseId: "course-be-cse",
      academicYearId: "ay-2026-27",
      semesterId: "sem-5",
      sectionId: "sec-cse-5a",
      admissionYear: 2024,
    },
  });

  const selectedDeptId = form.watch("departmentId");
  const selectedCourseId = form.watch("courseId");
  const selectedSemId = form.watch("semesterId");

  const deptCourses = useMemo(() => {
    const matched = courses.filter((c) => c.departmentId === selectedDeptId);
    return matched.length > 0 ? matched : courses;
  }, [courses, selectedDeptId]);

  const allSemesterOptions = useMemo(() => {
    const byNum = new Map<number, (typeof semesters)[number]>();
    for (const s of [...semesters].sort((a, b) => a.number - b.number)) {
      const existing = byNum.get(s.number);
      if (!existing || s.semesterId === `sem-${s.number}`) {
        byNum.set(s.number, s);
      }
    }
    const list = Array.from(byNum.values()).sort((a, b) => a.number - b.number);
    return list.length > 0 ? list : semesters;
  }, [semesters]);

  const filteredSections = useMemo(() => {
    const byDeptAndSem = sections.filter(
      (sec) => sec.departmentId === selectedDeptId && sec.semesterId === selectedSemId
    );
    if (byDeptAndSem.length > 0) return byDeptAndSem;
    const byDept = sections.filter((sec) => sec.departmentId === selectedDeptId);
    return byDept.length > 0 ? byDept : sections;
  }, [sections, selectedDeptId, selectedSemId]);

  // Keep course and section synchronized when department changes; preserve any chosen semester (1..8)
  useEffect(() => {
    if (deptCourses.length > 0 && !deptCourses.some((c) => c.courseId === selectedCourseId)) {
      form.setValue("courseId", deptCourses[0]!.courseId, { shouldValidate: true });
    }
  }, [deptCourses, selectedCourseId, form]);

  useEffect(() => {
    const currentSec = form.getValues("sectionId");
    if (filteredSections.length > 0 && !filteredSections.some((s) => s.sectionId === currentSec)) {
      form.setValue("sectionId", filteredSections[0]!.sectionId, { shouldValidate: true });
    }
  }, [filteredSections, form]);

  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    setServerError(null);
    try {
      await provisionUser(
        {
          ...values,
          role: "student",
          usn: values.usn?.trim().toUpperCase(),
        },
        user
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["students"] }),
        queryClient.invalidateQueries({ queryKey: ["users"] }),
      ]);
      toast.success(`Student ${values.displayName} onboarded cleanly.`);
      navigate("/admin/students");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to add student.";
      setServerError(msg);
      toast.error(msg);
    }
  };

  const errs = form.formState.errors;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add Single Student"
        description="Creates an authenticated student account and assigns USN, department, course, semester, and section."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Students", href: "/admin/students" },
          { label: "Add Single Student" },
        ]}
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Student Enrollment Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {serverError ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <form
            onSubmit={form.handleSubmit(onSubmit, () =>
              toast.error("Please fill all highlighted student enrollment fields.")
            )}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label htmlFor="stu-name">Full Name</Label>
              <Input id="stu-name" placeholder="e.g., Rakshith Rao" {...form.register("displayName")} />
              {errs.displayName ? (
                <p className="text-xs text-destructive">{errs.displayName.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-usn">USN</Label>
              <Input id="stu-usn" placeholder="4GE24EE001" {...form.register("usn")} />
              {errs.usn ? <p className="text-xs text-destructive">{errs.usn.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-email">Institutional Email</Label>
              <Input
                id="stu-email"
                type="email"
                placeholder="rakshith.4ge24ee001@gecmh.ac.in"
                {...form.register("email")}
              />
              {errs.email ? (
                <p className="text-xs text-destructive">{errs.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-password">Temporary Password (min 8 chars)</Label>
              <Input id="stu-password" type="password" {...form.register("password")} />
              {errs.password ? (
                <p className="text-xs text-destructive">{errs.password.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-phone">Phone (Optional)</Label>
              <Input id="stu-phone" placeholder="+91 99001 00000" {...form.register("phone")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-admyear">Admission Year</Label>
              <Input id="stu-admyear" type="number" {...form.register("admissionYear")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-dept">Department / Branch</Label>
              <NativeSelect id="stu-dept" {...form.register("departmentId")}>
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </NativeSelect>
              {errs.departmentId ? (
                <p className="text-xs text-destructive">{errs.departmentId.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-course">Course</Label>
              <NativeSelect id="stu-course" {...form.register("courseId")}>
                {deptCourses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
              {errs.courseId ? (
                <p className="text-xs text-destructive">{errs.courseId.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-ay">Academic Year</Label>
              <NativeSelect id="stu-ay" {...form.register("academicYearId")}>
                {academicYears.map((y) => (
                  <option key={y.academicYearId} value={y.academicYearId}>
                    {y.label}
                  </option>
                ))}
              </NativeSelect>
              {errs.academicYearId ? (
                <p className="text-xs text-destructive">{errs.academicYearId.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-sem">Semester (1–8)</Label>
              <NativeSelect id="stu-sem" {...form.register("semesterId")}>
                {allSemesterOptions.map((s) => (
                  <option key={s.semesterId} value={s.semesterId}>
                    {s.label}
                  </option>
                ))}
              </NativeSelect>
              {errs.semesterId ? (
                <p className="text-xs text-destructive">{errs.semesterId.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="stu-sec">Section</Label>
              <NativeSelect id="stu-sec" {...form.register("sectionId")}>
                {filteredSections.map((sec) => (
                  <option key={sec.sectionId} value={sec.sectionId}>
                    {sec.name}
                  </option>
                ))}
              </NativeSelect>
              {errs.sectionId ? (
                <p className="text-xs text-destructive">{errs.sectionId.message}</p>
              ) : null}
            </div>
            <div className="flex gap-2 pt-2 sm:col-span-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Creating Student…" : "Create Student Account"}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
