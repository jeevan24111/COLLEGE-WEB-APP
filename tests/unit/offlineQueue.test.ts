import { describe, it, expect, beforeEach } from "vitest";
import {
  enqueueOfflineAttendance,
  getOfflineAttendanceQueue,
  isLikelyNetworkError,
  removeQueuedAttendance,
} from "@/lib/utils/offlineAttendanceQueue";

describe("offlineAttendanceQueue", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("enqueues, dedupes by slot key, and removes sessions cleanly", () => {
    const base = {
      queuedByUid: "tch-1",
      subjectId: "sub-cs501",
      subjectCode: "BCS501",
      sectionId: "sec-cse-5a",
      sectionName: "CSE 5A",
      date: "2026-12-15",
      startTime: "09:00",
      endTime: "10:00",
      topic: "Trees",
      records: [
        {
          studentId: "stu-1",
          studentUid: "stu-1",
          usn: "4GE23CS001",
          studentName: "Aarav",
          status: "present" as const,
        },
      ],
    };

    const first = enqueueOfflineAttendance(base);
    expect(getOfflineAttendanceQueue("tch-1")).toHaveLength(1);

    // Same section/subject/date/startTime replaces existing entry cleanly
    const second = enqueueOfflineAttendance({ ...base, topic: "Graphs" });
    const queue = getOfflineAttendanceQueue("tch-1");
    expect(queue).toHaveLength(1);
    expect(queue[0]?.queueId).toBe(second.queueId);
    expect(queue[0]?.topic).toBe("Graphs");
    expect(second.queueId).not.toBe(first.queueId);

    removeQueuedAttendance(second.queueId);
    expect(getOfflineAttendanceQueue("tch-1")).toHaveLength(0);
  });

  it("detects fetch network errors reliably", () => {
    expect(isLikelyNetworkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isLikelyNetworkError(new Error("Validation error"))).toBe(false);
  });
});
