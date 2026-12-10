import { collection, getDocs, orderBy, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isUsingDemoAdapter, nowIso, randomId } from "@/services/shared/helpers";
import type {
  AttendanceRecord,
  AttendanceSummary,
  ClassSession,
  UserProfile,
} from "@/types/domain";

export async function getAttendanceSummaries(filter?: {
  studentUid?: string;
  sectionId?: string;
  subjectId?: string;
}): Promise<AttendanceSummary[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().attendanceSummaries;
    if (filter?.studentUid) list = list.filter((a) => a.studentUid === filter.studentUid);
    if (filter?.sectionId) list = list.filter((a) => a.sectionId === filter.sectionId);
    if (filter?.subjectId) list = list.filter((a) => a.subjectId === filter.subjectId);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.subjectId) constraints.push(where("subjectId", "==", filter.subjectId));
  const q = constraints.length
    ? query(collection(services.db, "attendanceSummaries"), ...constraints)
    : collection(services.db, "attendanceSummaries");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AttendanceSummary);
}

export async function getAttendanceRecords(filter?: {
  studentUid?: string;
  subjectId?: string;
  sectionId?: string;
}): Promise<AttendanceRecord[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().attendance;
    if (filter?.studentUid) list = list.filter((a) => a.studentUid === filter.studentUid);
    if (filter?.subjectId) list = list.filter((a) => a.subjectId === filter.subjectId);
    if (filter?.sectionId) list = list.filter((a) => a.sectionId === filter.sectionId);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  if (filter?.subjectId) constraints.push(where("subjectId", "==", filter.subjectId));
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  constraints.push(orderBy("date", "desc"));
  const snap = await getDocs(query(collection(services.db, "attendance"), ...constraints));
  return snap.docs.map((d) => d.data() as AttendanceRecord);
}

export async function getClassSessions(filter?: {
  teacherUid?: string;
  sectionId?: string;
}): Promise<ClassSession[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().classSessions;
    if (filter?.teacherUid) list = list.filter((c) => c.teacherUid === filter.teacherUid);
    if (filter?.sectionId) list = list.filter((c) => c.sectionId === filter.sectionId);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.teacherUid) constraints.push(where("teacherUid", "==", filter.teacherUid));
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  const q = constraints.length
    ? query(collection(services.db, "classSessions"), ...constraints)
    : collection(services.db, "classSessions");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ClassSession);
}

export async function submitAttendanceSession(
  input: {
    subjectId: string;
    sectionId: string;
    date: string;
    startTime: string;
    endTime: string;
    topic?: string;
    records: Array<{
      studentId: string;
      studentUid: string;
      usn?: string;
      studentName?: string;
      status: "present" | "absent";
    }>;
  },
  actor: UserProfile
): Promise<{ sessionId: string; recordedCount: number }> {
  if (isUsingDemoAdapter()) {
    const sessionId = `${input.sectionId}_${input.subjectId}_${input.date}_${input.startTime.replace(":", "")}`;
    updateDemoState((s) => {
      if (s.classSessions.some((cs) => cs.sessionId === sessionId)) {
        throw new Error(
          "Attendance has already been recorded for this class session. Use the correction workflow to update records."
        );
      }
      if (actor.role === "teacher") {
        const assigned = s.teacherAssignments.some(
          (a) =>
            a.teacherUid === actor.uid &&
            a.sectionId === input.sectionId &&
            a.subjectId === input.subjectId
        );
        if (!assigned) {
          throw new Error("You are not assigned to this subject and section.");
        }
      }

      const threshold = s.collegeSettings.attendanceThreshold;
      const subject = s.subjects.find((sub) => sub.subjectId === input.subjectId);
      const now = nowIso();

      s.classSessions.unshift({
        sessionId,
        subjectId: input.subjectId,
        sectionId: input.sectionId,
        teacherId: actor.uid,
        teacherUid: actor.uid,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        topic: input.topic ?? "",
        totalStudents: input.records.length,
        presentCount: input.records.filter((r) => r.status === "present").length,
        absentCount: input.records.filter((r) => r.status === "absent").length,
        status: "completed",
        createdAt: now,
        updatedAt: now,
      });

      for (const rec of input.records) {
        s.attendance.unshift({
          attendanceId: `${sessionId}_${rec.studentId}`,
          sessionId,
          studentId: rec.studentId,
          studentUid: rec.studentUid,
          usn: rec.usn,
          studentName: rec.studentName,
          subjectId: input.subjectId,
          sectionId: input.sectionId,
          date: input.date,
          status: rec.status,
          markedBy: actor.uid,
          markedAt: now,
          updatedAt: now,
        });

        const sumId = `${rec.studentId}_${input.subjectId}`;
        const existingSum = s.attendanceSummaries.find((sm) => sm.summaryId === sumId);
        const prevAttended = existingSum?.attendedClasses ?? 0;
        const prevTotal = existingSum?.totalClasses ?? 0;
        const newAttended = prevAttended + (rec.status === "present" ? 1 : 0);
        const newTotal = prevTotal + 1;
        const pct = Number(((newAttended / newTotal) * 100).toFixed(2));
        const isShortage = pct < threshold;

        const nextSummary: AttendanceSummary = {
          summaryId: sumId,
          studentId: rec.studentId,
          studentUid: rec.studentUid,
          subjectId: input.subjectId,
          subjectCode: subject?.subjectCode,
          subjectName: subject?.subjectName,
          sectionId: input.sectionId,
          attendedClasses: newAttended,
          totalClasses: newTotal,
          percentage: pct,
          threshold,
          isShortage,
          updatedAt: now,
        };

        if (existingSum) {
          s.attendanceSummaries = s.attendanceSummaries.map((sm) =>
            sm.summaryId === sumId ? nextSummary : sm
          );
        } else {
          s.attendanceSummaries.push(nextSummary);
        }

        if (isShortage) {
          s.notifications.unshift({
            notificationId: randomId("notif"),
            recipientUid: rec.studentUid,
            title: "Attendance Shortage Warning",
            message: `Your attendance in ${subject?.subjectCode ?? input.subjectId} is ${pct}%, below the required ${threshold}% threshold.`,
            type: "attendance",
            targetRoute: `/student/attendance/${input.subjectId}`,
            sourceEventId: `shortage_${sessionId}_${rec.studentUid}`,
            createdAt: now,
            isRead: false,
          });
        }
      }

      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "MARK_ATTENDANCE_SESSION",
        resourceType: "classSessions",
        resourceId: sessionId,
        afterSummary: {
          subjectId: input.subjectId,
          sectionId: input.sectionId,
          date: input.date,
          presentCount: input.records.filter((r) => r.status === "present").length,
        },
        createdAt: now,
      });
      return s;
    });
    return { sessionId, recordedCount: input.records.length };
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "submitAttendanceSession");
  const res = await fn(input);
  return res.data as { sessionId: string; recordedCount: number };
}

export async function correctAttendanceRecord(
  input: { attendanceId: string; newStatus: "present" | "absent"; reason: string },
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const target = s.attendance.find((a) => a.attendanceId === input.attendanceId);
      if (!target) throw new Error("Attendance record not found.");
      if (target.status === input.newStatus) {
        throw new Error("Attendance status is already set to this value.");
      }

      const oldStatus = target.status;
      const now = nowIso();
      s.attendance = s.attendance.map((a) =>
        a.attendanceId === input.attendanceId
          ? { ...a, status: input.newStatus, correctionReason: input.reason, correctedBy: actor.uid, updatedAt: now }
          : a
      );

      const threshold = s.collegeSettings.attendanceThreshold;
      const delta = input.newStatus === "present" ? 1 : -1;
      s.attendanceSummaries = s.attendanceSummaries.map((sm) => {
        if (sm.studentId !== target.studentId || sm.subjectId !== target.subjectId) return sm;
        const newAttended = Math.max(0, sm.attendedClasses + delta);
        const pct = sm.totalClasses > 0 ? Number(((newAttended / sm.totalClasses) * 100).toFixed(2)) : 0;
        return {
          ...sm,
          attendedClasses: newAttended,
          percentage: pct,
          isShortage: sm.totalClasses > 0 && pct < threshold,
          updatedAt: now,
        };
      });

      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "CORRECT_ATTENDANCE",
        resourceType: "attendance",
        resourceId: input.attendanceId,
        beforeSummary: { status: oldStatus },
        afterSummary: { status: input.newStatus },
        reason: input.reason,
        createdAt: now,
      });
      return s;
    });
    return;
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "correctAttendanceRecord");
  await fn(input);
}
