import { describe, it, expect } from "vitest";
import { detectFestivalTheme, resolveCampusTheme } from "@/lib/utils/festivalThemes";
import type { CollegeEvent } from "@/types/domain";

describe("festivalThemes calendar and event detection", () => {
  it("selects Christmas & Winter Fest in early-to-mid December", () => {
    const theme = detectFestivalTheme(new Date("2026-12-10T12:00:00Z"));
    expect(theme.id).toBe("winter-fest");
    expect(theme.particleShape).toBe("snowflake");
    expect(theme.greeting).toContain("Christmas");
  });

  it("selects Sankranti in mid January and Diwali/Dasara in October", () => {
    expect(detectFestivalTheme(new Date("2027-01-14T12:00:00Z")).id).toBe("sankranti");
    const diwali = detectFestivalTheme(new Date("2026-10-20T12:00:00Z"));
    expect(diwali.id).toBe("diwali-dasara");
    expect(diwali.particleShape).toBe("lantern");
  });

  it("switches automatically to Campus Tech & Cultural Fest near an upcoming college event in academic months", () => {
    const sampleEvents: CollegeEvent[] = [
      {
        eventId: "evt-spring-hack",
        title: "National Coding Hackathon",
        description: "24-hour student hackathon.",
        venue: "Main Auditorium",
        startDateTime: "2026-06-20T09:00:00Z",
        endDateTime: "2026-06-21T17:00:00Z",
        category: "technical",
        targetType: "college",
        targetIds: [],
        attachmentRefs: [],
        status: "published",
        createdBy: "admin-1",
        createdAt: "2026-06-01T00:00:00Z",
        updatedAt: "2026-06-01T00:00:00Z",
      },
    ];

    const resolved = resolveCampusTheme(new Date("2026-06-15T12:00:00Z"), sampleEvents);
    expect(resolved.theme.id).toBe("tech-fest");
    expect(resolved.theme.particleShape).toBe("spark");
    expect(resolved.daysUntilEvent).toBe(5);
  });

  it("falls back to Academic when no festival or near-term fest event matches", () => {
    expect(resolveCampusTheme(new Date("2026-06-15T12:00:00Z"), []).theme.id).toBe("academic");
  });
});
