import type { TimetableSlot } from "@/types/domain";

export interface TimetableConflict {
  type: "teacher" | "room" | "section";
  message: string;
  conflictingSlotId: string;
}

function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
}

export function timeRangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = toMinutes(startA);
  const a2 = toMinutes(endA);
  const b1 = toMinutes(startB);
  const b2 = toMinutes(endB);
  return a1 < b2 && b1 < a2;
}

export function detectTimetableConflicts(
  candidate: {
    slotId?: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    teacherId: string;
    sectionId: string;
    room: string;
  },
  existingSlots: TimetableSlot[]
): TimetableConflict[] {
  if (toMinutes(candidate.startTime) >= toMinutes(candidate.endTime)) {
    return [
      {
        type: "section",
        message: "End time must be strictly after start time.",
        conflictingSlotId: "time-range",
      },
    ];
  }

  const conflicts: TimetableConflict[] = [];
  for (const slot of existingSlots) {
    if (candidate.slotId && slot.slotId === candidate.slotId) continue;
    if (slot.status === "cancelled") continue;
    if (slot.dayOfWeek !== candidate.dayOfWeek) continue;
    if (!timeRangesOverlap(candidate.startTime, candidate.endTime, slot.startTime, slot.endTime)) {
      continue;
    }

    if (slot.sectionId === candidate.sectionId) {
      conflicts.push({
        type: "section",
        message: `Section already has ${slot.subjectName ?? slot.subjectId} (${slot.startTime}–${slot.endTime}).`,
        conflictingSlotId: slot.slotId,
      });
    }
    if (slot.teacherId === candidate.teacherId) {
      conflicts.push({
        type: "teacher",
        message: `Teacher is already scheduled in room ${slot.room} (${slot.startTime}–${slot.endTime}).`,
        conflictingSlotId: slot.slotId,
      });
    }
    if (slot.room.trim().toLowerCase() === candidate.room.trim().toLowerCase()) {
      conflicts.push({
        type: "room",
        message: `Room ${slot.room} is already occupied (${slot.startTime}–${slot.endTime}).`,
        conflictingSlotId: slot.slotId,
      });
    }
  }
  return conflicts;
}

export const DAY_ORDER = ["MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

export const DAY_LABELS: Record<string, string> = {
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
};

export function getTodayDayCode(date = new Date()): string {
  const map = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  return map[date.getDay()] ?? "MON";
}

export function isCurrentTimeInRange(startTime: string, endTime: string, now = new Date()): boolean {
  const currentMins = now.getHours() * 60 + now.getMinutes();
  return currentMins >= toMinutes(startTime) && currentMins <= toMinutes(endTime);
}

