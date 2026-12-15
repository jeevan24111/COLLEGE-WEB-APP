export type InternalAssessmentFormat =
  | "ia_test"
  | "assignment"
  | "practical"
  | "viva"
  | "project"
  | "seminar"
  | "cie_total";

export const INTERNAL_ASSESSMENT_FORMATS: Array<{
  value: InternalAssessmentFormat;
  label: string;
  defaultMax: number;
}> = [
  { value: "ia_test", label: "Internal Test (IA-1 / IA-2 / IA-3)", defaultMax: 30 },
  { value: "assignment", label: "Assignment Evaluation", defaultMax: 20 },
  { value: "practical", label: "Practical / Laboratory Marks", defaultMax: 50 },
  { value: "viva", label: "Viva Voce / Oral Exam", defaultMax: 25 },
  { value: "project", label: "Project / Mini-Project Work", defaultMax: 100 },
  { value: "seminar", label: "Technical Seminar / Quiz", defaultMax: 25 },
  { value: "cie_total", label: "Combined CIE Final Total", defaultMax: 50 },
];

export const VTU_GRADE_OPTIONS = [
  { grade: "O", label: "O — Outstanding (90–100%)", points: 10, pass: true },
  { grade: "A+", label: "A+ — Excellent (80–89%)", points: 9, pass: true },
  { grade: "A", label: "A — Very Good (70–79%)", points: 8, pass: true },
  { grade: "B+", label: "B+ — Good (60–69%)", points: 7, pass: true },
  { grade: "B", label: "B — Above Average (55–59%)", points: 6, pass: true },
  { grade: "C", label: "C — Average (50–54%)", points: 5, pass: true },
  { grade: "P", label: "P — Pass (40–49%)", points: 4, pass: true },
  { grade: "F", label: "F — Fail (<40%)", points: 0, pass: false },
  { grade: "Ab", label: "Ab — Absent", points: 0, pass: false },
] as const;

export type VtuGrade = (typeof VTU_GRADE_OPTIONS)[number]["grade"];

export function recommendVtuGrade(marksObtained: number, maxMarks: number): VtuGrade {
  if (!Number.isFinite(marksObtained) || !Number.isFinite(maxMarks) || maxMarks <= 0) {
    return "P";
  }
  const pct = (marksObtained / maxMarks) * 100;
  if (pct >= 90) return "O";
  if (pct >= 80) return "A+";
  if (pct >= 70) return "A";
  if (pct >= 60) return "B+";
  if (pct >= 55) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "P";
  return "F";
}

export function getGradePoints(grade: string): number {
  const normalized = grade.trim().toLowerCase();
  const match = VTU_GRADE_OPTIONS.find((g) => g.grade.toLowerCase() === normalized);
  return match?.points ?? 0;
}

export function isPassingGrade(grade: string): boolean {
  const g = grade.trim().toLowerCase();
  return g !== "f" && g !== "ab" && g !== "fail";
}

export function getFormatLabel(format: string): string {
  return INTERNAL_ASSESSMENT_FORMATS.find((f) => f.value === format)?.label ?? format;
}
