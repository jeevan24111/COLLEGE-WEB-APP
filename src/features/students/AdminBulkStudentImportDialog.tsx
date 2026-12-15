import { useMemo, useState, type ChangeEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import {
  bulkProvisionStudents,
  type BulkProvisionStudentsResult,
} from "@/services/users/userService";
import { downloadCsvFile, generateCsvContent, parseCsvContent } from "@/lib/utils/csv";
import {
  resolveBulkStudentRows,
  type BulkStudentDefaults,
} from "@/lib/utils/bulkStudents";
import type { StudentRecord } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AdminBulkStudentImportDialog({
  existingStudents,
}: {
  existingStudents: StudentRecord[];
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { departments, courses, academicYears, semesters, sections } = useAcademicReferences();

  const [open, setOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [batchResult, setBatchResult] = useState<BulkProvisionStudentsResult | null>(null);

  const [defaults, setDefaults] = useState<BulkStudentDefaults>({
    defaultPassword: "Password@123",
    departmentId: "dept-cse",
    courseId: "course-be-cse",
    academicYearId: "ay-2026-27",
    semesterId: "sem-5",
    sectionId: "sec-cse-5a",
    admissionYear: new Date().getFullYear(),
  });

  const parsedRows = useMemo(() => {
    if (!csvText.trim()) return [];
    const { rows } = parseCsvContent(csvText);
    return resolveBulkStudentRows(rows, defaults, {
      departments,
      courses,
      academicYears,
      semesters,
      sections,
      existingStudents,
    });
  }, [csvText, defaults, departments, courses, academicYears, semesters, sections, existingStudents]);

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

  const validRows = parsedRows.filter((r) => !r.error);
  const invalidRows = parsedRows.filter((r) => Boolean(r.error));

  const handleDownloadTemplate = () => {
    const sampleDept = departments[0]?.code ?? "CSE";
    const sampleCourse = courses[0]?.code ?? "BECSE";
    const sampleYear = academicYears[0]?.label ?? "2026-27";
    const sampleSem = allSemesterOptions.find((s) => s.number === 5)?.label ?? allSemesterOptions[0]?.label ?? "Semester 5";
    const sampleSec = sections[0]?.name ?? "CSE 5A";

    const csv = generateCsvContent(
      [
        "usn",
        "name",
        "email",
        "password",
        "phone",
        "department",
        "course",
        "academic_year",
        "semester",
        "section",
        "admission_year",
      ],
      [
        [
          "4GE24CS010",
          "Ananya Kulkarni",
          "ananya.4ge24cs010@gecmh.ac.in",
          "Password@123",
          "+91 98450 11111",
          sampleDept,
          sampleCourse,
          sampleYear,
          sampleSem,
          sampleSec,
          2024,
        ],
        [
          "4GE24CS011",
          "Rohan Verma",
          "rohan.4ge24cs011@gecmh.ac.in",
          "Password@123",
          "+91 98450 22222",
          sampleDept,
          sampleCourse,
          sampleYear,
          sampleSem,
          sampleSec,
          2024,
        ],
      ]
    );
    downloadCsvFile("bulk-students-template.csv", csv);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setBatchResult(null);
  };

  const handleImport = async () => {
    if (!user || validRows.length === 0) return;
    setSubmitting(true);
    setBatchResult(null);
    try {
      const result = await bulkProvisionStudents(
        validRows.map((r) => r.payload),
        user
      );
      setBatchResult(result);
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      if (result.createdCount > 0) {
        toast.success(`Imported ${result.createdCount} student account(s) cleanly.`);
      }
      if (result.failedCount > 0) {
        toast.warning(`${result.failedCount} row(s) could not be provisioned.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk import failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadResultReport = () => {
    if (!batchResult) return;
    const csv = generateCsvContent(
      ["Row", "USN", "Email", "Status", "Error"],
      batchResult.results.map((r) => [r.rowNumber, r.usn, r.email, r.status, r.error ?? ""])
    );
    downloadCsvFile("bulk-student-import-results.csv", csv);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setBatchResult(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Upload className="h-4 w-4" />
          Bulk Import CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Bulk Onboard Students (CSV)
          </DialogTitle>
          <DialogDescription>
            Upload or paste an entire class roster to create Supabase Auth identities, student
            profiles, and audit logs in a single batch (up to 200 students per upload).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground">
              Required columns: <code>usn</code>, <code>name</code>, <code>email</code>. Optional
              columns automatically fall back to the default batch values below.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="h-4 w-4" />
              Download CSV Template
            </Button>
          </div>

          <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs">Default Department</Label>
              <NativeSelect
                value={defaults.departmentId}
                onChange={(e) => setDefaults((d) => ({ ...d, departmentId: e.target.value }))}
              >
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Default Course</Label>
              <NativeSelect
                value={defaults.courseId}
                onChange={(e) => setDefaults((d) => ({ ...d, courseId: e.target.value }))}
              >
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Default Section</Label>
              <NativeSelect
                value={defaults.sectionId}
                onChange={(e) => setDefaults((d) => ({ ...d, sectionId: e.target.value }))}
              >
                {sections.map((s) => (
                  <option key={s.sectionId} value={s.sectionId}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Default Semester</Label>
              <NativeSelect
                value={defaults.semesterId}
                onChange={(e) => setDefaults((d) => ({ ...d, semesterId: e.target.value }))}
              >
                {allSemesterOptions.map((s) => (
                  <option key={s.semesterId} value={s.semesterId}>
                    {s.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Default Academic Year</Label>
              <NativeSelect
                value={defaults.academicYearId}
                onChange={(e) => setDefaults((d) => ({ ...d, academicYearId: e.target.value }))}
              >
                {academicYears.map((y) => (
                  <option key={y.academicYearId} value={y.academicYearId}>
                    {y.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Default Initial Password</Label>
              <Input
                value={defaults.defaultPassword}
                onChange={(e) => setDefaults((d) => ({ ...d, defaultPassword: e.target.value }))}
                placeholder="Password@123"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-csv-file">Upload CSV File</Label>
              <Input
                id="bulk-csv-file"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-admission-year">Default Admission Year</Label>
              <Input
                id="bulk-admission-year"
                type="number"
                value={defaults.admissionYear}
                onChange={(e) =>
                  setDefaults((d) => ({
                    ...d,
                    admissionYear: Number(e.target.value) || new Date().getFullYear(),
                  }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-csv-text">Or Paste CSV Rows</Label>
            <Textarea
              id="bulk-csv-text"
              rows={5}
              placeholder={"usn,name,email\n4GE24CS010,Ananya Kulkarni,ananya.4ge24cs010@gecmh.ac.in"}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setBatchResult(null);
              }}
              className="font-mono text-xs"
            />
          </div>

          {parsedRows.length > 0 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="secondary">{parsedRows.length} Total Rows</Badge>
                <Badge variant="success">{validRows.length} Ready</Badge>
                {invalidRows.length > 0 ? (
                  <Badge variant="destructive">{invalidRows.length} Invalid</Badge>
                ) : null}
              </div>

              <div className="max-h-52 overflow-auto rounded-md border">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th className="p-2 font-medium">Row</th>
                      <th className="p-2 font-medium">USN</th>
                      <th className="p-2 font-medium">Name</th>
                      <th className="p-2 font-medium">Email</th>
                      <th className="p-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {parsedRows.map((r) => (
                      <tr key={`${r.rowNumber}-${r.payload.email}`} className={r.error ? "bg-destructive/5" : ""}>
                        <td className="p-2 font-mono">{r.rowNumber}</td>
                        <td className="p-2 font-medium">{r.payload.usn || "—"}</td>
                        <td className="p-2">{r.payload.displayName || "—"}</td>
                        <td className="p-2">{r.payload.email || "—"}</td>
                        <td className="p-2">
                          {r.error ? (
                            <span className="inline-flex items-center gap-1 text-destructive">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              {r.error}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              Ready
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {batchResult ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-xs">
              <div>
                <p className="font-semibold text-foreground">
                  Batch Import Complete: {batchResult.createdCount} Created · {batchResult.failedCount} Failed
                </p>
                <p className="text-muted-foreground">
                  Created students can sign in immediately at /login with their email and initial password.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleDownloadResultReport}>
                <Download className="h-4 w-4" />
                Download Import Report
              </Button>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button
            type="button"
            disabled={submitting || validRows.length === 0 || validRows.length > 200}
            onClick={handleImport}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Provisioning {validRows.length} Students…
              </>
            ) : (
              <>Import {validRows.length} Valid Student{validRows.length === 1 ? "" : "s"}</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
