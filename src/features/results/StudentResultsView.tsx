import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Award,
  BellRing,
  ClipboardCheck,
  ExternalLink,
  Globe,
  Printer,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences, useStudentProfile } from "@/hooks/useCollegeData";
import { getResults } from "@/services/examinations/examinationService";
import {
  fetchVtuNotifications,
  getInternalMarks,
  type InternalMarkRecord,
} from "@/services/vtu/vtuService";
import { getFormatLabel, getGradePoints } from "@/lib/utils/vtuGrades";
import type { ResultRecord } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { DataTable } from "@/components/tables/DataTable";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function StudentResultsView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const { departments, semesters } = useAcademicReferences();
  const { data: student } = useStudentProfile(uid);

  const [selectedSemFilter, setSelectedSemFilter] = useState("all");
  const [vtuBranchCode, setVtuBranchCode] = useState("CSE");
  const [vtuSemesterNum, setVtuSemesterNum] = useState("5");

  const { data: results = [], isLoading: loadingRes } = useQuery({
    queryKey: ["results", uid],
    queryFn: () => getResults({ studentUid: uid, publishedOnly: true }),
    enabled: Boolean(uid),
  });

  const { data: internalMarks = [], isLoading: loadingInternals } = useQuery({
    queryKey: ["internalMarks", "student", uid],
    queryFn: () => getInternalMarks({ studentUid: uid, publishedOnly: true }),
    enabled: Boolean(uid),
  });

  const {
    data: vtuFeed,
    isLoading: loadingVtu,
    refetch: refetchVtu,
    isFetching: fetchingVtu,
  } = useQuery({
    queryKey: ["vtuLiveNotifications"],
    queryFn: fetchVtuNotifications,
    staleTime: 5 * 60 * 1000,
  });

  const allSemesterOptions = useMemo(() => {
    const byNum = new Map<number, (typeof semesters)[number]>();
    for (const s of [...semesters].sort((a, b) => a.number - b.number)) {
      const existing = byNum.get(s.number);
      if (!existing || s.semesterId === `sem-${s.number}`) byNum.set(s.number, s);
    }
    return Array.from(byNum.values()).sort((a, b) => a.number - b.number);
  }, [semesters]);

  const filteredResults = results.filter(
    (r) => selectedSemFilter === "all" || r.semesterId === selectedSemFilter
  );
  const filteredInternals = internalMarks.filter(
    (m) => selectedSemFilter === "all" || m.semesterId === selectedSemFilter
  );

  const estimatedSgpa = useMemo(() => {
    if (filteredResults.length === 0) return "—";
    const totalPts = filteredResults.reduce((acc, r) => acc + getGradePoints(r.grade), 0);
    return (totalPts / filteredResults.length).toFixed(2);
  }, [filteredResults]);

  const resultColumns: ColumnDef<ResultRecord>[] = [
    {
      accessorKey: "semesterId",
      header: "Semester",
      cell: ({ row }) =>
        semesters.find((s) => s.semesterId === row.original.semesterId)?.label ?? row.original.semesterId,
    },
    {
      accessorKey: "subjectName",
      header: "Subject",
      cell: ({ row }) => `${row.original.subjectCode ?? ""} — ${row.original.subjectName ?? row.original.subjectId}`,
    },
    {
      id: "marks",
      header: "Marks",
      cell: ({ row }) => `${row.original.marksObtained} / ${row.original.maxMarks}`,
    },
    {
      accessorKey: "grade",
      header: "VTU Grade",
      cell: ({ row }) => <Badge variant="outline">{row.original.grade}</Badge>,
    },
    {
      accessorKey: "resultStatus",
      header: "Result",
      cell: ({ row }) => (
        <Badge variant={row.original.resultStatus === "pass" ? "success" : "destructive"}>
          {row.original.resultStatus.toUpperCase()}
        </Badge>
      ),
    },
  ];

  const internalColumns: ColumnDef<InternalMarkRecord>[] = [
    {
      accessorKey: "format",
      header: "Format",
      cell: ({ row }) => <Badge variant="secondary">{getFormatLabel(row.original.format)}</Badge>,
    },
    { accessorKey: "assessmentTitle", header: "Assessment" },
    {
      accessorKey: "subjectCode",
      header: "Subject",
      cell: ({ row }) => `${row.original.subjectCode} — ${row.original.subjectName}`,
    },
    {
      id: "marks",
      header: "Marks",
      cell: ({ row }) => `${row.original.marksObtained} / ${row.original.maxMarks}`,
    },
    {
      accessorKey: "grade",
      header: "Grade",
      cell: ({ row }) => <Badge variant="outline">{row.original.grade}</Badge>,
    },
    { accessorKey: "teacherName", header: "Faculty" },
  ];

  const vtuItems = vtuFeed?.items ?? [];

  const copyUsnForVtu = () => {
    if (student?.usn && navigator.clipboard) {
      void navigator.clipboard.writeText(student.usn);
      toast.success(`Copied USN (${student.usn}) for VTU Results portal.`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results, Internal Marks & VTU Circulars"
        description="View semester results, faculty-uploaded internals (Assignment/Practical/Viva/Project/IA), all-branch VTU portals, and live VTU exam notifications."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Results" },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Grade Sheet
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Published Semester Results"
          value={results.length}
          subtitle={`Estimated SGPA: ${estimatedSgpa}`}
          icon={Award}
        />
        <StatCard
          title="Faculty Internal Marks"
          value={internalMarks.length}
          subtitle="Assignment, Practical, Viva & IA records"
          icon={ClipboardCheck}
          tone="success"
        />
        <StatCard
          title="VTU Exam Notifications"
          value={vtuItems.length}
          subtitle={vtuFeed?.source === "live" ? "Live fetched from vtu.ac.in" : "Official VTU portal links"}
          icon={BellRing}
        />
      </div>

      <Tabs defaultValue="my-results">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="my-results">
            My Results &amp; Internals ({filteredResults.length + filteredInternals.length})
          </TabsTrigger>
          <TabsTrigger value="vtu-branches">
            VTU Semester Results (All Branches)
          </TabsTrigger>
          <TabsTrigger value="vtu-notifications">
            VTU Notifications ({vtuItems.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="my-results" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Semester &amp; Internal Marks</h2>
            <NativeSelect
              aria-label="Filter by semester"
              className="w-56"
              value={selectedSemFilter}
              onChange={(e) => setSelectedSemFilter(e.target.value)}
            >
              <option value="all">All Semesters (1–8)</option>
              {allSemesterOptions.map((s) => (
                <option key={s.semesterId} value={s.semesterId}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Official Semester Results
            </h3>
            {loadingRes ? (
              <TableSkeleton rows={3} />
            ) : (
              <DataTable
                columns={resultColumns}
                data={filteredResults}
                searchPlaceholder="Search subject or grade…"
                emptyTitle="No published semester results yet"
                emptyDescription="Official semester results released by the college/VTU examination cell appear here."
              />
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Faculty Internal Assessment Marks (Assignments, Practicals, Viva, Projects &amp; IA)
            </h3>
            {loadingInternals ? (
              <TableSkeleton rows={3} />
            ) : (
              <DataTable
                columns={internalColumns}
                data={filteredInternals}
                searchPlaceholder="Search format, assessment, or subject…"
                emptyTitle="No published internal marks yet"
                emptyDescription="Once your faculty upload Assignment, Practical, Viva, Project, or IA marks, they appear here."
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="vtu-branches" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4 text-primary" />
                VTU Results Portal — All Branches &amp; Semesters (1–8)
              </CardTitle>
              <CardDescription>
                Select any B.E. branch and semester to check official VTU Belagavi examination results or copy your USN.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="vtu-branch" className="text-xs font-medium text-muted-foreground">
                    Branch
                  </label>
                  <NativeSelect
                    id="vtu-branch"
                    value={vtuBranchCode}
                    onChange={(e) => setVtuBranchCode(e.target.value)}
                  >
                    {departments.map((d) => (
                      <option key={d.departmentId} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="vtu-semester" className="text-xs font-medium text-muted-foreground">
                    Semester (1–8)
                  </label>
                  <NativeSelect
                    id="vtu-semester"
                    value={vtuSemesterNum}
                    onChange={(e) => setVtuSemesterNum(e.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={String(n)}>
                        Semester {n}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              <div className="rounded-xl border bg-muted/30 p-4 text-xs space-y-2">
                <p className="font-semibold text-foreground">
                  Selected: B.E. {vtuBranchCode} — Semester {vtuSemesterNum}
                  {student?.usn ? ` · Your USN: ${student.usn}` : ""}
                </p>
                <p className="text-muted-foreground">
                  VTU official results require entering your USN and VTU verification captcha directly on VTU&apos;s result servers.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {student?.usn ? (
                    <Button type="button" size="sm" variant="outline" onClick={copyUsnForVtu}>
                      Copy My USN ({student.usn})
                    </Button>
                  ) : null}
                  <Button asChild size="sm">
                    <a href="https://results.vtu.ac.in/" target="_blank" rel="noreferrer">
                      Open VTU Results Portal
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href="https://vtu.ac.in/en/category/examination/" target="_blank" rel="noreferrer">
                      VTU Exam Circulars
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vtu-notifications" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Live VTU Examination &amp; Result Notifications</h2>
              <p className="text-xs text-muted-foreground">
                Fetched directly from official Visvesvaraya Technological University (vtu.ac.in) feeds
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={fetchingVtu}
              onClick={() => void refetchVtu()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${fetchingVtu ? "animate-spin" : ""}`} />
              Refresh VTU Feed
            </Button>
          </div>

          {loadingVtu ? (
            <TableSkeleton rows={4} />
          ) : (
            <div className="space-y-2.5">
              {vtuItems.map((item) => (
                <Card key={`${item.id}-${item.link}`}>
                  <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{item.category}</Badge>
                        <span className="text-xs text-muted-foreground">{item.date}</span>
                      </div>
                      <p className="text-sm font-semibold">{item.title}</p>
                    </div>
                    <Button asChild size="sm" variant="outline" className="shrink-0">
                      <a href={item.link} target="_blank" rel="noreferrer">
                        Open Official Circular
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
