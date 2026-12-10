import * as admin from "firebase-admin";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { db, requireActiveCaller, writeAuditLog } from "../shared/firebase";
import { submitAttendanceSchema, correctAttendanceSchema } from "../shared/validation";
import { dispatchNotifications } from "../notifications/dispatcher";

/**
 * Submits a class attendance session atomically and idempotently.
 * Prevents duplicate attendance for the same session & student, verifies teacher scope,
 * recalculates attendanceSummaries, and sends shortage alerts when crossing below threshold.
 */
export const submitAttendanceSession = onCall(async (request) => {
  const caller = await requireActiveCaller(request, ["teacher", "admin"]);
  const parsed = submitAttendanceSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid attendance payload.", parsed.error.flatten());
  }

  const { subjectId, sectionId, date, startTime, endTime, topic, records } = parsed.data;

  // Verify teacher assignment unless caller is admin
  if (caller.role === "teacher") {
    const assignmentDocId = `${caller.uid}_${sectionId}_${subjectId}`;
    const assignmentSnap = await db.collection("teacherAssignments").doc(assignmentDocId).get();
    if (!assignmentSnap.exists) {
      throw new HttpsError(
        "permission-denied",
        "You are not assigned to teach this subject in the selected section."
      );
    }
  }

  const settingsSnap = await db.collection("collegeSettings").doc("main").get();
  const threshold = Number(settingsSnap.data()?.attendanceThreshold ?? 75);

  const sessionId = `${sectionId}_${subjectId}_${date}_${startTime.replace(":", "")}`;
  const sessionRef = db.collection("classSessions").doc(sessionId);

  const shortageAlerts: { uid: string; percentage: number }[] = [];

  await db.runTransaction(async (tx) => {
    const existingSession = await tx.get(sessionRef);
    if (existingSession.exists) {
      throw new HttpsError(
        "already-exists",
        "Attendance has already been recorded for this class session. Use the correction workflow to update individual records."
      );
    }

    const now = admin.firestore.FieldValue.serverTimestamp();

    // Read all existing summaries inside the transaction before writing
    const summaryRefs = records.map((rec) =>
      db.collection("attendanceSummaries").doc(`${rec.studentId}_${subjectId}`)
    );
    const summarySnaps = await Promise.all(summaryRefs.map((ref) => tx.get(ref)));

    tx.set(sessionRef, {
      sessionId,
      subjectId,
      sectionId,
      teacherId: caller.uid,
      teacherUid: caller.uid,
      date,
      startTime,
      endTime,
      topic: topic ?? "",
      status: "completed",
      totalStudents: records.length,
      presentCount: records.filter((r) => r.status === "present").length,
      absentCount: records.filter((r) => r.status === "absent").length,
      createdAt: now,
      updatedAt: now,
    });

    records.forEach((rec, index) => {
      const attendanceId = `${sessionId}_${rec.studentId}`;
      const attendanceRef = db.collection("attendance").doc(attendanceId);

      tx.set(attendanceRef, {
        attendanceId,
        sessionId,
        studentId: rec.studentId,
        studentUid: rec.studentUid,
        usn: rec.usn ?? "",
        studentName: rec.studentName ?? "",
        subjectId,
        sectionId,
        date,
        status: rec.status,
        markedBy: caller.uid,
        markedAt: now,
        updatedAt: now,
        correctionReason: null,
      });

      const summarySnap = summarySnaps[index];
      const summaryRef = summaryRefs[index];
      if (!summaryRef) return;

      const prevData = summarySnap?.exists
        ? (summarySnap.data() as { attendedClasses?: number; totalClasses?: number; isShortage?: boolean })
        : { attendedClasses: 0, totalClasses: 0, isShortage: false };

      const prevAttended = prevData.attendedClasses ?? 0;
      const prevTotal = prevData.totalClasses ?? 0;
      const newAttended = prevAttended + (rec.status === "present" ? 1 : 0);
      const newTotal = prevTotal + 1;
      const percentage = newTotal > 0 ? Number(((newAttended / newTotal) * 100).toFixed(2)) : 0;
      const isShortage = newTotal > 0 && percentage < threshold;

      tx.set(
        summaryRef,
        {
          summaryId: `${rec.studentId}_${subjectId}`,
          studentId: rec.studentId,
          studentUid: rec.studentUid,
          subjectId,
          sectionId,
          attendedClasses: newAttended,
          totalClasses: newTotal,
          percentage,
          threshold,
          isShortage,
          updatedAt: now,
        },
        { merge: true }
      );

      if (isShortage && (!prevData.isShortage || rec.status === "absent")) {
        shortageAlerts.push({ uid: rec.studentUid, percentage });
      }
    });
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorEmail: caller.email,
    actorRole: caller.role,
    action: "MARK_ATTENDANCE_SESSION",
    resourceType: "classSessions",
    resourceId: sessionId,
    afterSummary: {
      subjectId,
      sectionId,
      date,
      totalRecords: records.length,
    },
  });

  // Trigger shortage alerts outside transaction
  await Promise.all(
    shortageAlerts.map((alert) =>
      dispatchNotifications({
        recipientUids: [alert.uid],
        title: "Attendance Shortage Warning",
        message: `Your attendance in subject ${subjectId} is ${alert.percentage}%, below the required ${threshold}% threshold.`,
        type: "attendance",
        targetRoute: `/student/attendance/${subjectId}`,
        sourceEventId: `shortage_${sessionId}_${alert.uid}`,
      })
    )
  );

  return { sessionId, recordedCount: records.length };
});

/**
 * Authorized attendance correction with mandatory reason and immutable audit trail.
 */
export const correctAttendanceRecord = onCall(async (request) => {
  const caller = await requireActiveCaller(request, ["teacher", "admin"]);
  const parsed = correctAttendanceSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid attendance correction payload.", parsed.error.flatten());
  }

  const { attendanceId, newStatus, reason } = parsed.data;
  const attendanceRef = db.collection("attendance").doc(attendanceId);

  let oldStatus: "present" | "absent" = "present";
  let subjectId = "";
  let studentId = "";

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(attendanceRef);
    if (!snap.exists) {
      throw new HttpsError("not-found", "Attendance record not found.");
    }

    const record = snap.data() as {
      status: "present" | "absent";
      subjectId: string;
      sectionId: string;
      studentId: string;
      studentUid: string;
      markedBy: string;
    };

    if (caller.role === "teacher") {
      const assignmentDocId = `${caller.uid}_${record.sectionId}_${record.subjectId}`;
      const assignmentSnap = await tx.get(db.collection("teacherAssignments").doc(assignmentDocId));
      if (!assignmentSnap.exists) {
        throw new HttpsError("permission-denied", "You are not authorized to correct attendance for this class.");
      }
    }

    if (record.status === newStatus) {
      throw new HttpsError("failed-precondition", "Attendance status is already set to the requested value.");
    }

    oldStatus = record.status;
    subjectId = record.subjectId;
    studentId = record.studentId;

    const summaryRef = db.collection("attendanceSummaries").doc(`${studentId}_${subjectId}`);
    const summarySnap = await tx.get(summaryRef);
    const settingsSnap = await tx.get(db.collection("collegeSettings").doc("main"));
    const threshold = Number(settingsSnap.data()?.attendanceThreshold ?? 75);

    const now = admin.firestore.FieldValue.serverTimestamp();
    tx.update(attendanceRef, {
      status: newStatus,
      correctionReason: reason,
      correctedBy: caller.uid,
      updatedAt: now,
    });

    if (summarySnap.exists) {
      const summaryData = summarySnap.data() as { attendedClasses: number; totalClasses: number };
      const delta = newStatus === "present" ? 1 : -1;
      const newAttended = Math.max(0, summaryData.attendedClasses + delta);
      const total = summaryData.totalClasses;
      const percentage = total > 0 ? Number(((newAttended / total) * 100).toFixed(2)) : 0;
      tx.update(summaryRef, {
        attendedClasses: newAttended,
        percentage,
        isShortage: total > 0 && percentage < threshold,
        updatedAt: now,
      });
    }
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorEmail: caller.email,
    actorRole: caller.role,
    action: "CORRECT_ATTENDANCE",
    resourceType: "attendance",
    resourceId: attendanceId,
    beforeSummary: { status: oldStatus },
    afterSummary: { status: newStatus },
    reason,
  });

  return { attendanceId, oldStatus, newStatus };
});

