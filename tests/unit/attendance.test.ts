import { describe, it, expect } from "vitest";
import {
  calculateAdditionalClassesNeeded,
  calculateAttendanceStats,
  calculateOverallAttendance,
} from "@/lib/utils/attendance";

describe("attendance calculation utilities", () => {
  it("handles zero classes safely without NaN or division by zero", () => {
    const stats = calculateAttendanceStats(0, 0, 75);
    expect(stats.percentage).toBe(0);
    expect(stats.health).toBe("neutral");
    expect(stats.isShortage).toBe(false);
  });

  it("calculates percentage and detects shortage below 75%", () => {
    const stats = calculateAttendanceStats(36, 50, 75);
    expect(stats.percentage).toBe(72);
    expect(stats.absent).toBe(14);
    expect(stats.health).toBe("shortage");
    expect(stats.isShortage).toBe(true);
  });

  it("marks attendance >= threshold as good", () => {
    const stats = calculateAttendanceStats(40, 50, 75);
    expect(stats.percentage).toBe(80);
    expect(stats.health).toBe("good");
    expect(stats.isShortage).toBe(false);
  });

  it("computes exact additional consecutive classes needed to reach threshold", () => {
    // (36 + 6) / (50 + 6) = 42 / 56 = 75%
    const res = calculateAdditionalClassesNeeded(36, 50, 75);
    expect(res.classesNeeded).toBe(6);
    expect(res.alreadyAchieved).toBe(false);

    // (18 + 3) / (25 + 3) = 21 / 28 = 75%
    const res2 = calculateAdditionalClassesNeeded(18, 25, 75);
    expect(res2.classesNeeded).toBe(3);
  });

  it("returns 0 additional classes when target is already achieved", () => {
    const res = calculateAdditionalClassesNeeded(24, 28, 75);
    expect(res.classesNeeded).toBe(0);
    expect(res.alreadyAchieved).toBe(true);
  });

  it("handles invalid thresholds and impossible 100% recovery cleanly", () => {
    expect(calculateAdditionalClassesNeeded(10, 20, 0).isValidThreshold).toBe(false);
    expect(calculateAdditionalClassesNeeded(10, 20, 100).isImpossible).toBe(true);
  });

  it("aggregates overall attendance using total attended / total held sessions", () => {
    const overall = calculateOverallAttendance(
      [
        { attendedClasses: 24, totalClasses: 28 },
        { attendedClasses: 18, totalClasses: 25 },
        { attendedClasses: 22, totalClasses: 26 },
        { attendedClasses: 16, totalClasses: 24 },
        { attendedClasses: 12, totalClasses: 12 },
      ],
      75
    );
    // 92 / 115 = 80%
    expect(overall.attended).toBe(92);
    expect(overall.total).toBe(115);
    expect(overall.percentage).toBe(80);
  });
});

