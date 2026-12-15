import { Link } from "react-router-dom";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, UserPlus } from "lucide-react";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getStudents } from "@/services/users/userService";
import { downloadCsvFile, generateCsvContent } from "@/lib/utils/csv";
import type { StudentRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";
import { AdminBulkStudentImportDialog } from "@/features/students/AdminBulkStudentImportDialog";

export function AdminStudentsView() {
  const [deptFilter, setDeptFilter] = useState("all");

  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => getStudents() });
  const { departments, semesters, sections } = useAcademicReferences();

  const filtered = students.filter(
    (s) => deptFilter === "all" || s.departmentId === deptFilter
  );

  const exportCsv = () => {
    const csv = generateCsvContent(
      ["USN", "Name", "Email", "Department", "Semester", "Section", "Status"],
      filtered.map((s) => [
        s.usn,
        s.displayName,
        s.email,
        departments.find((d) => d.departmentId === s.departmentId)?.code ?? s.departmentId,
        semesters.find((sm) => sm.semesterId === s.semesterId)?.label ?? s.semesterId,
        sections.find((sec) => sec.sectionId === s.sectionId)?.name ?? s.sectionId,
        s.status,
      ])
    );
    downloadCsvFile("students-directory.csv", csv);
  };

  const columns: ColumnDef<StudentRecord>[] = [
    { accessorKey: "usn", header: "USN" },
    {
      accessorKey: "displayName",
      header: "Student Name",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{row.original.displayName}</span>
          {row.original.status !== "active" ? (
            <Badge variant="secondary">{row.original.status}</Badge>
          ) : null}
        </div>
      ),
    },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "departmentId",
      header: "Dept",
      cell: ({ row }) =>
        departments.find((d) => d.departmentId === row.original.departmentId)?.code ??
        row.original.departmentId,
    },
    {
      accessorKey: "semesterId",
      header: "Semester",
      cell: ({ row }) =>
        semesters.find((s) => s.semesterId === row.original.semesterId)?.label ??
        row.original.semesterId,
    },
    {
      accessorKey: "sectionId",
      header: "Section",
      cell: ({ row }) =>
        sections.find((s) => s.sectionId === row.original.sectionId)?.name ??
        row.original.sectionId,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        description="Search, filter, and manage enrolled students across departments and sections."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Students" },
        ]}
        actions={
          <>
            <AdminBulkStudentImportDialog existingStudents={students} />
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/students/new">
                <UserPlus className="h-4 w-4" />
                Add Single Student
              </Link>
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        data={filtered}
        searchPlaceholder="Search by USN, name, or email…"
        toolbarExtra={
          <NativeSelect
            aria-label="Filter by department"
            className="w-48"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.departmentId} value={d.departmentId}>
                {d.code} — {d.name}
              </option>
            ))}
          </NativeSelect>
        }
      />
    </div>
  );
}
