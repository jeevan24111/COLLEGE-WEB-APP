import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import { detectTimetableConflicts } from "@/lib/utils/timetable";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  upsertTableRow,
} from "@/services/shared/helpers";
import type { TimetableSlot } from "@/types/domain";

export async function getTimetables(filter?: {
  sectionId?: string;
  teacherId?: string;
}): Promise<TimetableSlot[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().timetables;
    if (filter?.sectionId) list = list.filter((t) => t.sectionId === filter.sectionId);
    if (filter?.teacherId) list = list.filter((t) => t.teacherId === filter.teacherId);
    return list;
  }
  const supabase = getSupabaseClient()!;
  let query = supabase.from("timetables").select("*");
  if (filter?.sectionId) query = query.eq("section_id", filter.sectionId);
  if (filter?.teacherId) query = query.eq("teacher_id", filter.teacherId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapRowToDomain<TimetableSlot>(row as Record<string, unknown>));
}

export async function createTimetableSlot(
  input: Omit<TimetableSlot, "slotId" | "status" | "createdAt" | "updatedAt">
): Promise<TimetableSlot> {
  const existing = await getTimetables();
  const conflicts = detectTimetableConflicts(input, existing);
  if (conflicts.length > 0) {
    throw new Error(conflicts.map((c) => c.message).join(" "));
  }

  const slotId = randomId("slot");
  const record: TimetableSlot = {
    ...input,
    slotId,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables.push(record);
      return s;
    });
    return record;
  }

  return upsertTableRow<TimetableSlot>(
    "timetables",
    record as unknown as Record<string, unknown>,
    "slot_id"
  );
}

export async function toggleTimetableSlotCancellation(
  slotId: string,
  isCancelled: boolean,
  cancellationReason?: string
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables = s.timetables.map((slot) =>
        slot.slotId === slotId
          ? {
              ...slot,
              isCancelled,
              cancellationReason: isCancelled ? cancellationReason ?? "Cancelled by administration" : "",
              status: isCancelled ? "cancelled" : "active",
              updatedAt: nowIso(),
            }
          : slot
      );
      return s;
    });
    return;
  }
  const supabase = getSupabaseClient()!;
  const { error } = await supabase
    .from("timetables")
    .update({
      is_cancelled: isCancelled,
      cancellation_reason: isCancelled ? cancellationReason ?? "Cancelled" : "",
      status: isCancelled ? "cancelled" : "active",
      updated_at: nowIso(),
    })
    .eq("slot_id", slotId);
  if (error) throw new Error(error.message);
}

export async function deleteTimetableSlot(slotId: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables = s.timetables.filter((slot) => slot.slotId !== slotId);
      return s;
    });
    return;
  }
  const supabase = getSupabaseClient()!;
  const { error } = await supabase.from("timetables").delete().eq("slot_id", slotId);
  if (error) throw new Error(error.message);
}
