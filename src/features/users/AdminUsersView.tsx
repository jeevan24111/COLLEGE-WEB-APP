import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { AlertCircle, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import {
  getUsers,
  provisionUser,
  toggleUserActiveStatus,
} from "@/services/users/userService";
import { userProvisionSchema } from "@/lib/validation/schemas";
import type { UserProfile } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type ProvisionValues = z.infer<typeof userProvisionSchema>;

export function AdminUsersView() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<UserProfile | null>(null);

  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: getUsers });
  const { departments, courses, academicYears, semesters, sections } = useAcademicReferences();

  const form = useForm<ProvisionValues>({
    resolver: zodResolver(userProvisionSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "Password@123",
      role: "student",
      phone: "",
      usn: "",
      employeeId: "",
      departmentId: "dept-cse",
      courseId: "course-be-cse",
      academicYearId: "ay-2026-27",
      semesterId: "sem-5",
      sectionId: "sec-cse-5a",
      admissionYear: 2024,
    },
  });

  const selectedRole = form.watch("role");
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

  useEffect(() => {
    if (deptCourses.length > 0 && !deptCourses.some((c) => c.courseId === selectedCourseId)) {
      form.setValue("courseId", deptCourses[0]!.courseId);
    }
  }, [deptCourses, selectedCourseId, form]);

  useEffect(() => {
    const currentSec = form.getValues("sectionId");
    if (filteredSections.length > 0 && !filteredSections.some((s) => s.sectionId === currentSec)) {
      form.setValue("sectionId", filteredSections[0]!.sectionId);
    }
  }, [filteredSections, form]);

  const errs = form.formState.errors;

  const onCreateUser = async (values: ProvisionValues) => {
    if (!currentUser) return;
    setServerError(null);
    try {
      await provisionUser(
        {
          ...values,
          usn: values.usn?.trim().toUpperCase(),
          employeeId: values.employeeId?.trim().toUpperCase(),
        },
        currentUser
      );
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      await queryClient.invalidateQueries({ queryKey: ["teachers"] });
      setCreateOpen(false);
      form.reset();
      toast.success(`Provisioned ${values.role} account for ${values.displayName}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to provision user.";
      setServerError(msg);
      toast.error(msg);
    }
  };

  const handleToggleConfirm = async () => {
    if (!toggleTarget || !currentUser) return;
    try {
      await toggleUserActiveStatus(toggleTarget.uid, !toggleTarget.isActive, currentUser);
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(
        `${toggleTarget.displayName} ${toggleTarget.isActive ? "deactivated" : "activated"}.`
      );
      setToggleTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const columns: ColumnDef<UserProfile>[] = [
    { accessorKey: "displayName", header: "Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => <RoleBadge role={row.original.role} />,
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) =>
        row.original.isActive ? (
          <Badge variant="success">Active</Badge>
        ) : (
          <Badge variant="destructive">Deactivated</Badge>
        ),
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={row.original.uid === currentUser?.uid}
          onClick={() => setToggleTarget(row.original)}
        >
          {row.original.isActive ? "Deactivate" : "Activate"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Provisioning & Access Control"
        description="Provision Student, Teacher, and Administrator accounts through trusted backend workflows."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Users" },
        ]}
        actions={
          <Dialog
            open={createOpen}
            onOpenChange={(open) => {
              setCreateOpen(open);
              if (!open) setServerError(null);
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm">
                <UserPlus className="h-4 w-4" />
                Provision Account
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>Provision New Institutional Account</DialogTitle>
                <DialogDescription>
                  Creates the Supabase Authentication identity, assigns trusted role claims, and links academic profile.
                </DialogDescription>
              </DialogHeader>
              {serverError ? (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              ) : null}
              <form
                onSubmit={form.handleSubmit(onCreateUser, () =>
                  toast.error("Please fill all highlighted required fields.")
                )}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Full Name</Label>
                    <Input {...form.register("displayName")} />
                    {errs.displayName ? (
                      <p className="text-xs text-destructive">{errs.displayName.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Label>Role</Label>
                    <NativeSelect {...form.register("role")}>
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Administrator</option>
                    </NativeSelect>
                  </div>
                  <div className="space-y-1">
                    <Label>Institutional Email</Label>
                    <Input type="email" {...form.register("email")} />
                    {errs.email ? (
                      <p className="text-xs text-destructive">{errs.email.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Label>Initial Password</Label>
                    <Input type="password" {...form.register("password")} />
                    {errs.password ? (
                      <p className="text-xs text-destructive">{errs.password.message}</p>
                    ) : null}
                  </div>
                </div>

                {selectedRole === "student" ? (
                  <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>USN</Label>
                      <Input placeholder="4GE24CS010" {...form.register("usn")} />
                      {errs.usn ? <p className="text-xs text-destructive">{errs.usn.message}</p> : null}
                    </div>
                    <div className="space-y-1">
                      <Label>Department</Label>
                      <NativeSelect {...form.register("departmentId")}>
                        {departments.map((d) => (
                          <option key={d.departmentId} value={d.departmentId}>
                            {d.code} — {d.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="space-y-1">
                      <Label>Course</Label>
                      <NativeSelect {...form.register("courseId")}>
                        {deptCourses.map((c) => (
                          <option key={c.courseId} value={c.courseId}>
                            {c.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="space-y-1">
                      <Label>Academic Year</Label>
                      <NativeSelect {...form.register("academicYearId")}>
                        {academicYears.map((y) => (
                          <option key={y.academicYearId} value={y.academicYearId}>
                            {y.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="space-y-1">
                      <Label>Semester (1–8)</Label>
                      <NativeSelect {...form.register("semesterId")}>
                        {allSemesterOptions.map((s) => (
                          <option key={s.semesterId} value={s.semesterId}>
                            {s.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="space-y-1">
                      <Label>Section</Label>
                      <NativeSelect {...form.register("sectionId")}>
                        {filteredSections.map((sec) => (
                          <option key={sec.sectionId} value={sec.sectionId}>
                            {sec.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>
                ) : null}

                {selectedRole === "teacher" ? (
                  <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Employee ID</Label>
                      <Input placeholder="FAC-CSE-022" {...form.register("employeeId")} />
                      {errs.employeeId ? (
                        <p className="text-xs text-destructive">{errs.employeeId.message}</p>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <Label>Department</Label>
                      <NativeSelect {...form.register("departmentId")}>
                        {departments.map((d) => (
                          <option key={d.departmentId} value={d.departmentId}>
                            {d.code} — {d.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>
                ) : null}

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Provisioning…" : "Create Account"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <DataTable
        columns={columns}
        data={users}
        searchPlaceholder="Search users by name, email, or role…"
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(o) => !o && setToggleTarget(null)}
        title={toggleTarget?.isActive ? "Deactivate Account?" : "Activate Account?"}
        description={`Are you sure you want to ${
          toggleTarget?.isActive ? "deactivate" : "reactivate"
        } ${toggleTarget?.displayName}?`}
        destructive={Boolean(toggleTarget?.isActive)}
        confirmLabel={toggleTarget?.isActive ? "Deactivate" : "Activate"}
        onConfirm={handleToggleConfirm}
      />
    </div>
  );
}
