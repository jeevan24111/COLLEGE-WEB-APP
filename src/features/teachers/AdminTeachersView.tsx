import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { AlertCircle, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getTeachers, provisionUser } from "@/services/users/userService";
import { userProvisionSchema } from "@/lib/validation/schemas";
import type { TeacherRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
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

type TeacherProvisionValues = z.infer<typeof userProvisionSchema>;

export function AdminTeachersView() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: teachers = [] } = useQuery({ queryKey: ["teachers"], queryFn: getTeachers });
  const { departments } = useAcademicReferences();

  const form = useForm<TeacherProvisionValues>({
    resolver: zodResolver(userProvisionSchema),
    defaultValues: {
      role: "teacher",
      displayName: "",
      email: "",
      password: "Password@123",
      phone: "",
      employeeId: "",
      departmentId: "dept-cse",
    },
  });

  useEffect(() => {
    if (departments.length > 0 && !form.getValues("departmentId")) {
      form.setValue("departmentId", departments[0]?.departmentId ?? "dept-cse");
    }
  }, [departments, form]);

  const onAddTeacher = async (values: TeacherProvisionValues) => {
    if (!user) return;
    setServerError(null);
    try {
      await provisionUser(
        {
          ...values,
          role: "teacher",
          employeeId: values.employeeId?.trim().toUpperCase(),
        },
        user
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["teachers"] }),
        queryClient.invalidateQueries({ queryKey: ["users"] }),
      ]);
      toast.success(`Teacher ${values.displayName} added cleanly.`);
      form.reset({
        role: "teacher",
        displayName: "",
        email: "",
        password: "Password@123",
        phone: "",
        employeeId: "",
        departmentId: values.departmentId || departments[0]?.departmentId || "dept-cse",
      });
      setAddOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to add teacher.";
      setServerError(msg);
      toast.error(msg);
    }
  };

  const columns: ColumnDef<TeacherRecord>[] = [
    { accessorKey: "employeeId", header: "Employee ID" },
    { accessorKey: "displayName", header: "Faculty Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "departmentId",
      header: "Department",
      cell: ({ row }) =>
        departments.find((d) => d.departmentId === row.original.departmentId)?.code ??
        row.original.departmentId,
    },
    {
      id: "subjects",
      header: "Assigned Subjects",
      cell: ({ row }) => `${row.original.assignedSubjectIds.length} subject(s)`,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "active" ? "success" : "secondary"}>
          {row.original.status}
        </Badge>
      ),
    },
  ];

  const errs = form.formState.errors;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Directory"
        description="Manage faculty profiles, add individual teachers, and assign classes."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Teachers" },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/teacher-assignments">Assign Classes</Link>
            </Button>
            <Dialog
              open={addOpen}
              onOpenChange={(open) => {
                setAddOpen(open);
                if (!open) setServerError(null);
              }}
            >
              <DialogTrigger asChild>
                <Button size="sm">
                  <UserPlus className="h-4 w-4" />
                  Add Single Teacher
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Add Single Teacher</DialogTitle>
                  <DialogDescription>
                    Creates a Supabase Faculty Authentication account and links the faculty directory profile.
                  </DialogDescription>
                </DialogHeader>

                {serverError ? (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                ) : null}

                <form
                  onSubmit={form.handleSubmit(onAddTeacher, () =>
                    toast.error("Please fill all required faculty details correctly.")
                  )}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="teacher-name">Full Name</Label>
                    <Input
                      id="teacher-name"
                      placeholder="e.g., Prof. Anitha Kulkarni"
                      {...form.register("displayName")}
                    />
                    {errs.displayName ? (
                      <p className="text-xs text-destructive">{errs.displayName.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="teacher-empid">Employee ID</Label>
                    <Input
                      id="teacher-empid"
                      placeholder="FAC-EEE-009"
                      {...form.register("employeeId")}
                    />
                    {errs.employeeId ? (
                      <p className="text-xs text-destructive">{errs.employeeId.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="teacher-dept">Department</Label>
                    <NativeSelect id="teacher-dept" {...form.register("departmentId")}>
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
                  <div className="space-y-1">
                    <Label htmlFor="teacher-email">Institutional Email</Label>
                    <Input
                      id="teacher-email"
                      type="email"
                      placeholder="anitha.eee@gecmh.ac.in"
                      {...form.register("email")}
                    />
                    {errs.email ? (
                      <p className="text-xs text-destructive">{errs.email.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="teacher-phone">Phone (Optional)</Label>
                    <Input
                      id="teacher-phone"
                      placeholder="+91 98450 00000"
                      {...form.register("phone")}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="teacher-password">Initial Password (min 8 chars)</Label>
                    <Input
                      id="teacher-password"
                      type="password"
                      {...form.register("password")}
                    />
                    {errs.password ? (
                      <p className="text-xs text-destructive">{errs.password.message}</p>
                    ) : null}
                  </div>
                  <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setAddOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                      {form.formState.isSubmitting ? "Creating Teacher…" : "Create Teacher Account"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={teachers}
        searchPlaceholder="Search by Employee ID or faculty name…"
      />
    </div>
  );
}
