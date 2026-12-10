import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { detectTimetableConflicts } from "@/lib/utils/timetable";
import { isUsingDemoAdapter, nowIso, randomId } from "@/services/shared/helpers";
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
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.teacherId) constraints.push(where("teacherId", "==", filter.teacherId));
  const q = constraints.length
    ? query(collection(services.db, "timetables"), ...constraints)
    : collection(services.db, "timetables");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as TimetableSlot);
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

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "timetables", slotId), record);
  return record;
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
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "timetables", slotId), {
    isCancelled,
    cancellationReason: isCancelled ? cancellationReason ?? "Cancelled" : "",
    status: isCancelled ? "cancelled" : "active",
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTimetableSlot(slotId: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables = s.timetables.filter((slot) => slot.slotId !== slotId);
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await deleteDoc(doc(services.db, "timetables", slotId));
}
