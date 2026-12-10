import { describe, it, expect } from "vitest";
import { detectTimetableConflicts } from "@/lib/utils/timetable";
import type { TimetableSlot } from "@/types/domain";

const existing: TimetableSlot[] = [
  {
    slotId: "slot-1",
    academicYearId: "ay-2026-27",
    semesterId: "sem-5",
    sectionId: "sec-cse-5a",
    dayOfWeek: "MON",
    startTime: "09:00",
    endTime: "10:00",
    subjectId: "sub-21cs52",
    teacherId: "tch-uid-1",
    room: "LH-201",
    status: "active",
    createdAt: "",
    updatedAt: "",
  },
];

describe("timetable conflict detection", () => {
  it("flags teacher, room, and section overlaps", () => {
    const conflicts = detectTimetableConflicts(
      {
        dayOfWeek: "MON",
        startTime: "09:30",
        endTime: "10:30",
        teacherId: "tch-uid-1",
        sectionId: "sec-cse-5a",
        room: "LH-201",
      },
      existing
    );
    expect(conflicts.map((c) => c.type).sort()).toEqual(["room", "section", "teacher"]);
  });

  it("allows non-overlapping slots on the same day", () => {
    const conflicts = detectTimetableConflicts(
      {
        dayOfWeek: "MON",
        startTime: "10:00",
        endTime: "11:00",
        teacherId: "tch-uid-1",
        sectionId: "sec-cse-5a",
        room: "LH-201",
      },
      existing
    );
    expect(conflicts).toHaveLength(0);
  });

  it("rejects inverted time ranges", () => {
    const conflicts = detectTimetableConflicts(
      {
        dayOfWeek: "TUE",
        startTime: "11:00",
        endTime: "10:00",
        teacherId: "tch-uid-2",
        sectionId: "sec-cse-5b",
        room: "LH-202",
      },
      existing
    );
    expect(conflicts).toHaveLength(1);
  });
});

