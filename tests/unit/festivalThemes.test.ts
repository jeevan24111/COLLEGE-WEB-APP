import { describe, it, expect } from "vitest";
import { detectFestivalTheme } from "@/features/auth/festivalThemes";

describe("festivalThemes calendar detection", () => {
  it("selects Winter Fest in early-to-mid December", () => {
    expect(detectFestivalTheme(new Date("2026-12-10T12:00:00Z")).id).toBe("winter-fest");
  });

  it("selects Sankranti in mid January", () => {
    expect(detectFestivalTheme(new Date("2027-01-14T12:00:00Z")).id).toBe("sankranti");
  });

  it("selects Diwali/Dasara in October", () => {
    expect(detectFestivalTheme(new Date("2026-10-20T12:00:00Z")).id).toBe("diwali-dasara");
  });

  it("falls back to Academic during non-festival months", () => {
    expect(detectFestivalTheme(new Date("2026-06-15T12:00:00Z")).id).toBe("academic");
  });
});
