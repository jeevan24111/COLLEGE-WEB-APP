import { describe, it, expect } from "vitest";
import {
  INTERNAL_ASSESSMENT_FORMATS,
  VTU_GRADE_OPTIONS,
  getGradePoints,
  isPassingGrade,
  recommendVtuGrade,
} from "@/lib/utils/vtuGrades";

describe("vtuGrades utilities", () => {
  it("recommends accurate VTU grades from percentage scores", () => {
    expect(recommendVtuGrade(92, 100)).toBe("O");
    expect(recommendVtuGrade(45, 50)).toBe("O");
    expect(recommendVtuGrade(83, 100)).toBe("A+");
    expect(recommendVtuGrade(74, 100)).toBe("A");
    expect(recommendVtuGrade(62, 100)).toBe("B+");
    expect(recommendVtuGrade(56, 100)).toBe("B");
    expect(recommendVtuGrade(51, 100)).toBe("C");
    expect(recommendVtuGrade(42, 100)).toBe("P");
    expect(recommendVtuGrade(35, 100)).toBe("F");
  });

  it("provides multiple internal assessment formats and full VTU grade options", () => {
    const formatValues = INTERNAL_ASSESSMENT_FORMATS.map((f) => f.value);
    expect(formatValues).toContain("assignment");
    expect(formatValues).toContain("practical");
    expect(formatValues).toContain("viva");
    expect(formatValues).toContain("project");
    expect(formatValues).toContain("ia_test");

    expect(VTU_GRADE_OPTIONS.length).toBeGreaterThanOrEqual(8);
    expect(getGradePoints("O")).toBe(10);
    expect(getGradePoints("A+")).toBe(9);
    expect(isPassingGrade("B+")).toBe(true);
    expect(isPassingGrade("F")).toBe(false);
    expect(isPassingGrade("Ab")).toBe(false);
  });
});
