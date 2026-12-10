"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import {
  getAcademicYears,
  getCourses,
  getDepartments,
  getSections,
  getSemesters,
  getUsers,
  provisionUser,
  toggleUserActiveStatus,
} from "@/services/collegeService";
import { userProvisionSchema } from "@/schemas";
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

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<UserProfile | null>(null);

  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: getUsers });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });
  const { data: courses = [] } = useQuery({ queryKey: ["courses"], queryFn: getCourses });
  const { data: academicYears = [] } = useQuery({ queryKey: ["academicYears"], queryFn: getAcademicYears });
  const { data: semesters = [] } = useQuery({ queryKey: ["semesters"], queryFn: getSemesters });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });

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

  const onCreateUser = async (values: ProvisionValues) => {
    if (!currentUser) return;
    try {
      await provisionUser(values, currentUser);
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      await queryClient.invalidateQueries({ queryKey: ["teachers"] });
      setCreateOpen(false);
      form.reset();
      toast.success(`Provisioned ${values.role} account for ${values.displayName}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to provision user.");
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
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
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
                  Creates the Firebase Authentication identity, assigns trusted role claims, and links academic profile.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onCreateUser)} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Full Name</Label>
                    <Input {...form.register("displayName")} />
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
                  </div>
                  <div className="space-y-1">
                    <Label>Initial Password</Label>
                    <Input type="password" {...form.register("password")} />
                  </div>
                </div>

                {selectedRole === "student" ? (
                  <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>USN</Label>
                      <Input placeholder="4GE24CS010" {...form.register("usn")} />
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
                        {courses.map((c) => (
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
                      <Label>Semester</Label>
                      <NativeSelect {...form.register("semesterId")}>
                        {semesters.map((s) => (
                          <option key={s.semesterId} value={s.semesterId}>
                            {s.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="space-y-1">
                      <Label>Section</Label>
                      <NativeSelect {...form.register("sectionId")}>
                        {sections.map((sec) => (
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

