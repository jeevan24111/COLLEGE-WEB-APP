import { describe, it, expect, beforeEach } from "vitest";
import {
  calculateAttendanceStats,
  calculateAdditionalClassesNeeded,
} from "@/lib/utils/attendance";
import {
  detectTimetableConflicts,
  timeRangesOverlap,
  DAY_ORDER,
} from "@/lib/utils/timetable";
import {
  INTERNAL_ASSESSMENT_FORMATS,
  VTU_GRADE_OPTIONS,
  getFormatLabel,
  getGradePoints,
  isPassingGrade,
  recommendVtuGrade,
} from "@/lib/utils/vtuGrades";
import {
  detectFestivalTheme,
  resolveCampusTheme,
} from "@/lib/utils/festivalThemes";
import {
  PERMISSION_MATRIX,
  canAccessRoutePrefix,
  getDefaultDashboardRoute,
  hasPermission,
  type PermissionAction,
  type ResourceName,
} from "@/lib/permissions/rbac";
import {
  generateCsvContent,
  parseCsvContent,
} from "@/lib/utils/csv";
import {
  resolveBulkStudentRows,
  type BulkStudentDefaults,
} from "@/lib/utils/bulkStudents";
import {
  enqueueOfflineAttendance,
  getOfflineAttendanceQueue,
  isLikelyNetworkError,
  removeQueuedAttendance,
} from "@/lib/utils/offlineAttendanceQueue";
import {
  assignmentSchema,
  attendanceCorrectionSchema,
  examSchema,
  feeSchema,
  loginSchema,
  noticeSchema,
  offlinePaymentSchema,
  resultSchema,
  timetableSlotSchema,
} from "@/lib/validation/schemas";
import {
  camelToSnakeKey,
  mapDomainToRow,
  mapRowToDomain,
  snakeToCamelKey,
} from "@/services/shared/helpers";
import { createInitialDemoState } from "@/lib/demo/demoData";
import type { TimetableSlot, UserRole } from "@/types/domain";

// -----------------------------------------------------------------------------
// 1. Attendance Math & Recovery Predictor Combinatorial Matrix (360 cases)
// -----------------------------------------------------------------------------
const attendanceCases: Array<[number, number, number]> = [];
for (const threshold of [60, 70, 75, 80, 85, 90]) {
  for (let total = 0; total <= 55; total += 5) {
    for (let ratioStep = 0; ratioStep <= 4; ratioStep += 1) {
      const attended = Math.min(total, Math.floor((total * ratioStep) / 4));
      attendanceCases.push([attended, total, threshold]);
    }
  }
}

describe("Exhaustive Suite — 1. Attendance & Recovery Invariants", () => {
  it.each(attendanceCases)(
    "enforces mathematical bounds & shortage invariants for attended=%i, total=%i, threshold=%i%%",
    (attended, total, threshold) => {
      const stats = calculateAttendanceStats(attended, total, threshold);
      expect(stats.total).toBe(total);
      expect(stats.attended).toBeLessThanOrEqual(stats.total);
      expect(stats.attended + stats.absent).toBe(stats.total);
      expect(stats.percentage).toBeGreaterThanOrEqual(0);
      expect(stats.percentage).toBeLessThanOrEqual(100);

      const rec = calculateAdditionalClassesNeeded(attended, total, threshold);
      expect(rec.isValidThreshold).toBe(true);
      if (total === 0) {
        expect(rec.noData).toBe(true);
        expect(stats.health).toBe("neutral");
        return;
      }

      if (stats.percentage >= threshold) {
        expect(stats.isShortage).toBe(false);
        expect(rec.alreadyAchieved).toBe(true);
        expect(rec.classesNeeded).toBe(0);
      } else {
        expect(stats.isShortage).toBe(true);
        const achievedPct =
          ((attended + rec.classesNeeded) / (total + rec.classesNeeded)) * 100;
        expect(achievedPct + 1e-9).toBeGreaterThanOrEqual(threshold);
        if (rec.classesNeeded > 0) {
          const oneLessPct =
            ((attended + rec.classesNeeded - 1) /
              (total + rec.classesNeeded - 1)) *
            100;
          expect(oneLessPct).toBeLessThan(threshold);
        }
      }
    }
  );

  it.each([0, -5, -1, 101, 150, Number.NaN])(
    "flags invalid threshold=%s safely",
    (badThreshold) => {
      const rec = calculateAdditionalClassesNeeded(10, 20, badThreshold);
      expect(rec.isValidThreshold).toBe(false);
    }
  );
});

// -----------------------------------------------------------------------------
// 2. Timetable Interval Overlap & 3-Way Conflict Matrix (240 cases)
// -----------------------------------------------------------------------------
const baseSlots: TimetableSlot[] = [
  {
    slotId: "slot-mon-9",
    academicYearId: "ay-2026-27",
    semesterId: "sem-5",
    sectionId: "sec-cse-5a",
    dayOfWeek: "MON",
    startTime: "09:00",
    endTime: "10:00",
    subjectId: "sub-bcs501",
    subjectName: "SEPM",
    teacherId: "tch-1",
    room: "CS-101",
    status: "active",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    slotId: "slot-mon-11-cancelled",
    academicYearId: "ay-2026-27",
    semesterId: "sem-5",
    sectionId: "sec-cse-5a",
    dayOfWeek: "MON",
    startTime: "11:00",
    endTime: "12:00",
    subjectId: "sub-bcs502",
    subjectName: "CN",
    teacherId: "tch-1",
    room: "CS-102",
    status: "cancelled",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
];

const intervalPairs: Array<[string, string, string, string, boolean]> = [];
const times = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00"];
for (let i = 0; i < times.length - 1; i += 1) {
  for (let j = 0; j < times.length - 1; j += 1) {
    const s1 = times[i]!;
    const e1 = times[i + 1]!;
    const s2 = times[j]!;
    const e2 = times[j + 1]!;
    // Adjacent intervals with identical end/start must NOT overlap
    const expected = s1 === s2 && e1 === e2;
    intervalPairs.push([s1, e1, s2, e2, expected]);
  }
}

const slotConflictCases: Array<{
  day: string;
  start: string;
  end: string;
  teacher: string;
  section: string;
  room: string;
  expectedTypes: Array<"section" | "teacher" | "room">;
}> = [];
for (const day of DAY_ORDER) {
  for (const [start, end] of [
    ["09:00", "10:00"],
    ["09:30", "10:30"],
    ["10:00", "11:00"],
    ["11:00", "12:00"],
  ]) {
    for (const [teacher, section, room] of [
      ["tch-1", "sec-cse-5a", "cs-101"],
      ["tch-1", "sec-ece-5a", "EC-201"],
      ["tch-2", "sec-cse-5a", "EC-201"],
      ["tch-2", "sec-ece-5a", "CS-101"],
      ["tch-2", "sec-ece-5a", "EC-201"],
    ]) {
      const overlapsMon9 =
        day === "MON" && timeRangesOverlap(start!, end!, "09:00", "10:00");
      const expected: Array<"section" | "teacher" | "room"> = [];
      if (overlapsMon9) {
        if (section === "sec-cse-5a") expected.push("section");
        if (teacher === "tch-1") expected.push("teacher");
        if (room!.toLowerCase() === "cs-101") expected.push("room");
      }
      slotConflictCases.push({
        day,
        start: start!,
        end: end!,
        teacher: teacher!,
        section: section!,
        room: room!,
        expectedTypes: expected,
      });
    }
  }
}

describe("Exhaustive Suite — 2. Timetable Conflict Matrix", () => {
  it.each(intervalPairs)(
    "checks exact half-hour boundary overlap for %s–%s vs %s–%s",
    (s1, e1, s2, e2, expected) => {
      expect(timeRangesOverlap(s1, e1, s2, e2)).toBe(expected);
    }
  );

  it.each(slotConflictCases)(
    "detects expected conflict tuple on $day $start-$end ($teacher/$section/$room)",
    ({ day, start, end, teacher, section, room, expectedTypes }) => {
      const conflicts = detectTimetableConflicts(
        {
          dayOfWeek: day,
          startTime: start,
          endTime: end,
          teacherId: teacher,
          sectionId: section,
          room,
        },
        baseSlots
      );
      expect(conflicts.map((c) => c.type).sort()).toEqual(expectedTypes.sort());
    }
  );
});

// -----------------------------------------------------------------------------
// 3. VTU Grading Classifier, Points & Assessment Formats (220+ cases)
// -----------------------------------------------------------------------------
const gradeScoreCases: Array<[number, number, string]> = [];
for (const maxMarks of [20, 25, 30, 50, 100]) {
  for (let step = 0; step <= 20; step += 1) {
    const obtained = Number(((maxMarks * step) / 20).toFixed(2));
    const pct = (obtained / maxMarks) * 100;
    const expected =
      pct >= 90
        ? "O"
        : pct >= 80
        ? "A+"
        : pct >= 70
        ? "A"
        : pct >= 60
        ? "B+"
        : pct >= 55
        ? "B"
        : pct >= 50
        ? "C"
        : pct >= 40
        ? "P"
        : "F";
    gradeScoreCases.push([obtained, maxMarks, expected]);
  }
}

describe("Exhaustive Suite — 3. VTU Grading & Assessment Matrix", () => {
  it.each(gradeScoreCases)(
    "classifies %f / %i as VTU grade %s cleanly",
    (obtained, maxMarks, expected) => {
      const grade = recommendVtuGrade(obtained, maxMarks);
      expect(grade).toBe(expected);
      expect(isPassingGrade(grade)).toBe(expected !== "F");
    }
  );

  it.each(VTU_GRADE_OPTIONS)(
    "validates grade option %s points & pass status",
    (opt) => {
      expect(getGradePoints(opt.grade)).toBe(opt.points);
      expect(getGradePoints(` ${opt.grade.toLowerCase()} `)).toBe(opt.points);
      expect(isPassingGrade(opt.grade)).toBe(opt.pass);
    }
  );

  it.each(INTERNAL_ASSESSMENT_FORMATS)(
    "resolves non-empty format label & positive maxMarks for %s",
    (fmt) => {
      expect(getFormatLabel(fmt.value)).toBe(fmt.label);
      expect(fmt.defaultMax).toBeGreaterThan(0);
    }
  );
});

// -----------------------------------------------------------------------------
// 4. Calendar-Aware Festival Theme Resolver Across All 365 Days (366 cases)
// -----------------------------------------------------------------------------
const allYearDays: Array<[string, number]> = [];
for (let dayOffset = 0; dayOffset < 365; dayOffset += 1) {
  const dt = new Date(Date.UTC(2026, 0, 1 + dayOffset, 12, 0, 0));
  allYearDays.push([dt.toISOString(), dayOffset]);
}

describe("Exhaustive Suite — 4. Calendar Festival Engine (365 Days)", () => {
  it.each(allYearDays)(
    "returns a complete valid FestivalTheme for %s (day %i)",
    (iso) => {
      const dt = new Date(iso);
      const theme = detectFestivalTheme(dt);
      const resolved = resolveCampusTheme(dt, []);
      expect(theme.id).toBeTruthy();
      expect(theme.shortLabel.length).toBeGreaterThan(0);
      expect(theme.greeting.length).toBeGreaterThan(0);
      expect(theme.particleColors).toHaveLength(3);
      expect(resolved.theme.id).toBe(theme.id);
    }
  );

  it.each([
    ["2026-01-14T12:00:00Z", "sankranti"],
    ["2026-01-26T12:00:00Z", "republic"],
    ["2026-04-02T12:00:00Z", "spring-ugadi"],
    ["2026-08-15T12:00:00Z", "independence"],
    ["2026-09-05T12:00:00Z", "teachers-day"],
    ["2026-10-20T12:00:00Z", "diwali-dasara"],
    ["2026-12-25T12:00:00Z", "winter-fest"],
  ])("maps key campus holiday %s -> %s", (iso, expectedId) => {
    expect(detectFestivalTheme(new Date(iso)).id).toBe(expectedId);
  });
});

// -----------------------------------------------------------------------------
// 5. RBAC Matrix Across Every Role x Resource x Action (192 cells + route matrix)
// -----------------------------------------------------------------------------
const rbacCells: Array<[UserRole, ResourceName, PermissionAction, boolean]> = [];
for (const role of ["student", "teacher", "admin"] as UserRole[]) {
  const resources = Object.keys(PERMISSION_MATRIX[role]) as ResourceName[];
  for (const res of resources) {
    for (const action of ["read", "create", "update", "delete"] as PermissionAction[]) {
      rbacCells.push([
        role,
        res,
        action,
        PERMISSION_MATRIX[role][res].includes(action),
      ]);
    }
  }
}

const routeCases: Array<[UserRole, string, boolean]> = [];
for (const role of ["student", "teacher", "admin"] as UserRole[]) {
  for (const path of [
    "/student/dashboard",
    "/student/results",
    "/teacher/dashboard",
    "/teacher/results",
    "/admin/dashboard",
    "/admin/students",
    "/login",
  ]) {
    const allowed =
      path.startsWith("/login") ||
      (path.startsWith("/student") && role === "student") ||
      (path.startsWith("/teacher") && role === "teacher") ||
      (path.startsWith("/admin") && role === "admin");
    routeCases.push([role, path, allowed]);
  }
}

describe("Exhaustive Suite — 5. RBAC & Portal Guard Matrix", () => {
  it.each(rbacCells)(
    "enforces permission matrix for role=%s resource=%s action=%s => %s",
    (role, resource, action, expected) => {
      expect(hasPermission(role, resource, action)).toBe(expected);
    }
  );

  it.each(routeCases)(
    "guards route prefix for role=%s path=%s => %s",
    (role, path, expected) => {
      expect(canAccessRoutePrefix(role, path)).toBe(expected);
    }
  );

  it("denies all permissions when role is null or undefined and routes defaults cleanly", () => {
    expect(hasPermission(null, "students", "read")).toBe(false);
    expect(hasPermission(undefined, "users", "create")).toBe(false);
    expect(getDefaultDashboardRoute("student")).toBe("/student/dashboard");
    expect(getDefaultDashboardRoute("teacher")).toBe("/teacher/dashboard");
    expect(getDefaultDashboardRoute("admin")).toBe("/admin/dashboard");
  });
});

// -----------------------------------------------------------------------------
// 6. Bulk Student CSV, Schema Validation, Offline Queue & Row Mappers (120+ cases)
// -----------------------------------------------------------------------------
const branchVariants = [
  ["CSE", "dept-cse"],
  ["cse", "dept-cse"],
  ["ECE", "dept-ece"],
  ["EEE", "dept-eee"],
  ["ME", "dept-me"],
  ["CV", "dept-cv"],
  ["CE", "dept-cv"],
  ["AI & DS", "dept-aids"],
  ["AI&DS", "dept-aids"],
  ["aids", "dept-aids"],
];

const DEMO_STATE = createInitialDemoState();
const {
  departments: DEMO_DEPARTMENTS,
  courses: DEMO_COURSES,
  academicYears: DEMO_ACADEMIC_YEARS,
  semesters: DEMO_SEMESTERS,
  sections: DEMO_SECTIONS,
  students: DEMO_STUDENTS,
} = DEMO_STATE;

const defaults: BulkStudentDefaults = {
  defaultPassword: "Password@123",
  departmentId: "dept-cse",
  courseId: "course-be-cse",
  academicYearId: "ay-2026-27",
  semesterId: "sem-5",
  sectionId: "sec-cse-5a",
  admissionYear: 2024,
};

describe("Exhaustive Suite — 6. Bulk CSV, Schemas, Queue & Row Mappers", () => {
  it.each(branchVariants)(
    "resolves branch CSV value '%s' -> %s across all 8 semesters",
    (branchCode, expectedDeptId) => {
      for (let semNum = 1; semNum <= 8; semNum += 1) {
        const idx = `${expectedDeptId.replace("dept-", "")}${semNum}`.toUpperCase();
        const csv = generateCsvContent(
          ["usn", "name", "email", "department", "semester"],
          [[`4GE24${idx}01`, `Student ${idx}`, `stu.${idx}@gecmh.ac.in`, branchCode, `Semester ${semNum}`]]
        );
        const { rows } = parseCsvContent(csv);
        const resolved = resolveBulkStudentRows(rows, defaults, {
          departments: DEMO_DEPARTMENTS,
          courses: DEMO_COURSES,
          academicYears: DEMO_ACADEMIC_YEARS,
          semesters: DEMO_SEMESTERS,
          sections: DEMO_SECTIONS,
          existingStudents: DEMO_STUDENTS,
        });
        expect(resolved[0]?.error).toBeNull();
        expect(resolved[0]?.payload?.departmentId).toBe(expectedDeptId);
        expect(resolved[0]?.payload?.semesterId).toBe(`sem-${semNum}`);
      }
    }
  );

  it.each([
    ["bad-email", "Password@123", false],
    ["aarav@gecmh.ac.in", "123", false],
    ["aarav@gecmh.ac.in", "Password@123", true],
    ["  prof.sharma@gecmh.ac.in  ", "Secret@99", true],
  ])("validates loginSchema email=%s password=%s -> %s", (email, password, ok) => {
    expect(loginSchema.safeParse({ email, password }).success).toBe(ok);
  });

  it("validates notice, assignment, submission review, attendance correction, timetable, exam, result, and fee schemas", () => {
    expect(
      noticeSchema.safeParse({
        title: "VTU Exam Time Table",
        description: "Draft semester end examination schedule uploaded.",
        category: "exam",
        targetType: "college",
        targetIds: [],
      }).success
    ).toBe(true);
    expect(
      assignmentSchema.safeParse({
        subjectId: "sub-1",
        sectionId: "sec-1",
        semesterId: "sem-5",
        title: "Lab Record 1",
        description: "Complete exercises 1 through 5 cleanly.",
        issueDate: "2026-12-10",
        dueDate: "2026-12-20",
        maxMarks: 25,
        allowSubmission: true,
      }).success
    ).toBe(true);
    expect(
      attendanceCorrectionSchema.safeParse({ newStatus: "present", reason: "Lab duty verified" }).success
    ).toBe(true);
    expect(
      timetableSlotSchema.safeParse({
        academicYearId: "ay-1",
        semesterId: "sem-5",
        sectionId: "sec-1",
        dayOfWeek: "THU",
        startTime: "10:00",
        endTime: "11:00",
        subjectId: "sub-1",
        teacherId: "tch-1",
        room: "LH-201",
      }).success
    ).toBe(true);
    expect(
      examSchema.safeParse({
        title: "IA Test 2",
        examType: "internal",
        subjectId: "sub-1",
        academicYearId: "ay-1",
        semesterId: "sem-5",
        sectionId: "sec-1",
        examDate: "2026-12-22",
        startTime: "09:30",
        endTime: "11:00",
        venue: "Main Block 101",
        instructions: "Bring calculator.",
      }).success
    ).toBe(true);
    expect(
      resultSchema.safeParse({
        studentId: "stu-1",
        subjectId: "sub-1",
        semesterId: "sem-5",
        academicYearId: "ay-1",
        marksObtained: 44,
        maxMarks: 50,
        grade: "A+",
        resultStatus: "pass",
        isPublished: true,
      }).success
    ).toBe(true);
    expect(
      feeSchema.safeParse({
        studentId: "stu-1",
        academicYearId: "ay-1",
        description: "Tuition Fee 2026",
        totalAmount: 24500,
        dueDate: "2026-12-31",
      }).success
    ).toBe(true);
    expect(
      offlinePaymentSchema.safeParse({
        amount: 5000,
        paymentMode: "cash",
        receiptReference: "REC-01",
        notes: "Cash",
      }).success
    ).toBe(true);
  });

  describe("Offline Queue & Row Mapper Stress", () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it("handles 40 multi-teacher queued attendance sessions cleanly", () => {
      const queuedIds: string[] = [];
      for (let i = 0; i < 40; i += 1) {
        const uid = i % 2 === 0 ? "tch-a" : "tch-b";
        const item = enqueueOfflineAttendance({
          queuedByUid: uid,
          subjectId: `sub-${i}`,
          subjectCode: `BCS50${i}`,
          sectionId: "sec-cse-5a",
          sectionName: "CSE 5A",
          date: "2026-12-16",
          startTime: "09:00",
          endTime: "10:00",
          records: [],
        });
        queuedIds.push(item.queueId);
      }
      expect(getOfflineAttendanceQueue("tch-a")).toHaveLength(20);
      expect(getOfflineAttendanceQueue("tch-b")).toHaveLength(20);
      queuedIds.forEach((id) => removeQueuedAttendance(id));
      expect(getOfflineAttendanceQueue()).toHaveLength(0);
    });

    it.each([
      "Failed to fetch",
      "NetworkError when attempting to fetch resource",
      "net::ERR_INTERNET_DISCONNECTED",
      "Load failed",
    ])("identifies network failure message '%s' as offline-queueable", (msg) => {
      expect(isLikelyNetworkError(new Error(msg))).toBe(true);
    });

    it.each([
      ["student_uid", "studentUid"],
      ["photo_url", "photoURL"],
      ["marks_obtained", "marksObtained"],
      ["is_published", "isPublished"],
      ["department_id", "departmentId"],
      ["academic_year_id", "academicYearId"],
    ])("round-trips key %s <-> %s", (snake, camel) => {
      expect(snakeToCamelKey(snake)).toBe(camel);
      expect(camelToSnakeKey(camel)).toBe(snake);
      const round = mapRowToDomain<Record<string, string>>(mapDomainToRow({ [camel]: "ok" }));
      expect(round[camel]).toBe("ok");
    });
  });
});
