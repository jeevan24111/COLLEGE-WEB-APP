import { submitAttendanceSession } from "@/services/attendance/attendanceService";
import type { UserProfile } from "@/types/domain";

const OFFLINE_QUEUE_KEY = "gecmh_offline_attendance_queue";
export const OFFLINE_QUEUE_EVENT = "gecmh-offline-queue-change";

export interface QueuedAttendanceRecord {
  studentId: string;
  studentUid: string;
  usn: string;
  studentName: string;
  status: "present" | "absent";
}

export interface QueuedAttendanceSession {
  queueId: string;
  queuedAt: string;
  queuedByUid: string;
  subjectId: string;
  subjectCode: string;
  sectionId: string;
  sectionName: string;
  date: string;
  startTime: string;
  endTime: string;
  topic?: string;
  records: QueuedAttendanceRecord[];
}

let syncInFlight = false;

function notifyQueueChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_EVENT));
  }
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("net::") ||
    msg.includes("fetch failed")
  );
}

export function getOfflineAttendanceQueue(uid?: string): QueuedAttendanceSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list = parsed as QueuedAttendanceSession[];
    return uid ? list.filter((item) => item.queuedByUid === uid) : list;
  } catch {
    return [];
  }
}

function writeQueue(list: QueuedAttendanceSession[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors cleanly
  }
  notifyQueueChange();
}

export function enqueueOfflineAttendance(
  session: Omit<QueuedAttendanceSession, "queueId" | "queuedAt">
): QueuedAttendanceSession {
  const existing = getOfflineAttendanceQueue();
  const dedupeKey = `${session.sectionId}_${session.subjectId}_${session.date}_${session.startTime}`;
  const filtered = existing.filter(
    (item) => `${item.sectionId}_${item.subjectId}_${item.date}_${item.startTime}` !== dedupeKey
  );
  const entry: QueuedAttendanceSession = {
    ...session,
    queueId: `offline-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    queuedAt: new Date().toISOString(),
  };
  writeQueue([entry, ...filtered]);
  return entry;
}

export function removeQueuedAttendance(queueId: string): void {
  const existing = getOfflineAttendanceQueue();
  writeQueue(existing.filter((item) => item.queueId !== queueId));
}

export async function syncOfflineAttendanceQueue(
  actor: UserProfile
): Promise<{ syncedCount: number; remainingCount: number; lastError?: string }> {
  if (syncInFlight) {
    const remainingCount = getOfflineAttendanceQueue(actor.uid).length;
    return { syncedCount: 0, remainingCount };
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const remainingCount = getOfflineAttendanceQueue(actor.uid).length;
    return { syncedCount: 0, remainingCount };
  }

  const all = getOfflineAttendanceQueue();
  const mine = all.filter((item) => item.queuedByUid === actor.uid);
  if (mine.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  syncInFlight = true;
  let syncedCount = 0;
  let lastError: string | undefined;
  const completedIds = new Set<string>();

  try {
    for (const item of mine) {
      try {
        await submitAttendanceSession(
          {
            subjectId: item.subjectId,
            sectionId: item.sectionId,
            date: item.date,
            startTime: item.startTime,
            endTime: item.endTime,
            topic: item.topic,
            records: item.records,
          },
          actor
        );
        completedIds.add(item.queueId);
        syncedCount += 1;
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          lastError = "Network unavailable during sync.";
          break;
        }
        const msg = err instanceof Error ? err.message : "Sync failed.";
        if (msg.toLowerCase().includes("already been recorded") || msg.toLowerCase().includes("already booked")) {
          // Idempotent duplicate session already exists remotely — drop stale queue item
          completedIds.add(item.queueId);
        } else {
          lastError = msg;
          completedIds.add(item.queueId);
        }
      }
    }

    if (completedIds.size > 0) {
      const next = getOfflineAttendanceQueue().filter((item) => !completedIds.has(item.queueId));
      writeQueue(next);
    }
  } finally {
    syncInFlight = false;
  }

  return {
    syncedCount,
    remainingCount: getOfflineAttendanceQueue(actor.uid).length,
    lastError,
  };
}
