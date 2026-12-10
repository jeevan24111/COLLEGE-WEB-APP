/**
 * Development-only Firebase Emulator Seed Script.
 * Seeds Auth + Firestore emulators (127.0.0.1:9099 and 127.0.0.1:8080) with sample institution data.
 * Usage:
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npx tsx scripts/seed-emulator.ts
 */
import { createInitialDemoState, DEMO_ACCOUNTS } from "../src/lib/demo/demoData";

async function main() {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    console.error(
      "Refusing to run seed script without FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST set."
    );
    process.exit(1);
  }

  const admin = (await import(
    /* webpackIgnore: true */ "../functions/node_modules/firebase-admin"
  )) as typeof import("../functions/node_modules/firebase-admin");
  if (admin.apps.length === 0) {
    admin.initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "college-web-app-dev" });
  }

  const auth = admin.auth();
  const db = admin.firestore();
  const state = createInitialDemoState();

  for (const user of state.users) {
    const acct = DEMO_ACCOUNTS.find((a) => a.uid === user.uid);
    try {
      await auth.createUser({
        uid: user.uid,
        email: user.email,
        password: acct?.password ?? "Password@123",
        displayName: user.displayName,
        disabled: !user.isActive,
      });
    } catch {
      // Ignore if already seeded
    }
    await auth.setCustomUserClaims(user.uid, { role: user.role });
    await db.collection("users").doc(user.uid).set(user);
  }

  await db.collection("collegeSettings").doc("main").set(state.collegeSettings);

  for (const d of state.departments) await db.collection("departments").doc(d.departmentId).set(d);
  for (const c of state.courses) await db.collection("courses").doc(c.courseId).set(c);
  for (const ay of state.academicYears) await db.collection("academicYears").doc(ay.academicYearId).set(ay);
  for (const sem of state.semesters) await db.collection("semesters").doc(sem.semesterId).set(sem);
  for (const sec of state.sections) await db.collection("sections").doc(sec.sectionId).set(sec);
  for (const sub of state.subjects) await db.collection("subjects").doc(sub.subjectId).set(sub);
  for (const stu of state.students) await db.collection("students").doc(stu.studentId).set(stu);
  for (const tch of state.teachers) await db.collection("teachers").doc(tch.teacherId).set(tch);
  for (const ta of state.teacherAssignments) {
    await db.collection("teacherAssignments").doc(ta.assignmentId).set(ta);
    await db
      .collection("teacherSections")
      .doc(`${ta.teacherUid}_${ta.sectionId}`)
      .set({ teacherUid: ta.teacherUid, sectionId: ta.sectionId });
  }
  for (const tt of state.timetables) await db.collection("timetables").doc(tt.slotId).set(tt);
  for (const cs of state.classSessions) await db.collection("classSessions").doc(cs.sessionId).set(cs);
  for (const att of state.attendance) await db.collection("attendance").doc(att.attendanceId).set(att);
  for (const sum of state.attendanceSummaries) await db.collection("attendanceSummaries").doc(sum.summaryId).set(sum);
  for (const ex of state.examinations) await db.collection("examinations").doc(ex.examId).set(ex);
  for (const res of state.results) await db.collection("results").doc(res.resultId).set(res);
  for (const n of state.notices) await db.collection("notices").doc(n.noticeId).set(n);
  for (const a of state.assignments) await db.collection("assignments").doc(a.assignmentId).set(a);
  for (const sub of state.assignmentSubmissions) await db.collection("assignmentSubmissions").doc(sub.submissionId).set(sub);
  for (const f of state.fees) await db.collection("fees").doc(f.feeId).set(f);
  for (const ft of state.feeTransactions) await db.collection("feeTransactions").doc(ft.transactionId).set(ft);
  for (const ev of state.events) await db.collection("events").doc(ev.eventId).set(ev);
  for (const notif of state.notifications) await db.collection("notifications").doc(notif.notificationId).set(notif);
  for (const log of state.auditLogs) await db.collection("auditLogs").doc(log.logId).set(log);

  console.log("Firebase Emulator Suite seeded successfully.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

