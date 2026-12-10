import * as admin from "firebase-admin";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { auth, db, requireActiveCaller, writeAuditLog } from "../shared/firebase";
import { provisionUserSchema, updateUserStatusSchema } from "../shared/validation";

/**
 * Trusted admin-only provisioning for Student, Teacher, and Admin accounts.
 * Never expose privileged account creation to public client registration.
 */
export const provisionUserAccount = onCall(async (request) => {
  const caller = await requireActiveCaller(request, ["admin"]);
  const parsed = provisionUserSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid user provisioning payload.", parsed.error.flatten());
  }

  const input = parsed.data;
  if (input.role === "student" && !input.studentProfile) {
    throw new HttpsError("invalid-argument", "Student profile fields are required for student accounts.");
  }
  if (input.role === "teacher" && !input.teacherProfile) {
    throw new HttpsError("invalid-argument", "Teacher profile fields are required for teacher accounts.");
  }

  const userRecord = await auth.createUser({
    email: input.email,
    password: input.password,
    displayName: input.displayName,
    disabled: false,
  });

  await auth.setCustomUserClaims(userRecord.uid, { role: input.role });

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();

  batch.set(db.collection("users").doc(userRecord.uid), {
    uid: userRecord.uid,
    displayName: input.displayName,
    email: input.email,
    role: input.role,
    phone: input.phone ?? "",
    photoURL: "",
    isActive: true,
    notificationPreferences: {
      inApp: true,
      push: true,
      attendanceAlerts: true,
      feeReminders: true,
    },
    createdAt: now,
    updatedAt: now,
  });

  if (input.role === "student" && input.studentProfile) {
    batch.set(db.collection("students").doc(userRecord.uid), {
      studentId: userRecord.uid,
      uid: userRecord.uid,
      displayName: input.displayName,
      email: input.email,
      usn: input.studentProfile.usn.toUpperCase(),
      departmentId: input.studentProfile.departmentId,
      courseId: input.studentProfile.courseId,
      academicYearId: input.studentProfile.academicYearId,
      semesterId: input.studentProfile.semesterId,
      sectionId: input.studentProfile.sectionId,
      admissionYear: input.studentProfile.admissionYear,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  }

  if (input.role === "teacher" && input.teacherProfile) {
    batch.set(db.collection("teachers").doc(userRecord.uid), {
      teacherId: userRecord.uid,
      uid: userRecord.uid,
      displayName: input.displayName,
      email: input.email,
      employeeId: input.teacherProfile.employeeId.toUpperCase(),
      departmentId: input.teacherProfile.departmentId,
      assignedSubjectIds: [],
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  }

  await batch.commit();

  await writeAuditLog({
    actorUid: caller.uid,
    actorEmail: caller.email,
    actorRole: caller.role,
    action: "PROVISION_USER",
    resourceType: "users",
    resourceId: userRecord.uid,
    afterSummary: {
      email: input.email,
      role: input.role,
      displayName: input.displayName,
    },
  });

  return { uid: userRecord.uid, role: input.role, email: input.email };
});

/**
 * Trusted admin-only update for user activation status, role claims, and display fields.
 */
export const updateUserStatusOrRole = onCall(async (request) => {
  const caller = await requireActiveCaller(request, ["admin"]);
  const parsed = updateUserStatusSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid user update payload.", parsed.error.flatten());
  }

  const { targetUid, isActive, role, displayName, phone } = parsed.data;
  const userRef = db.collection("users").doc(targetUid);
  const existingSnap = await userRef.get();
  if (!existingSnap.exists) {
    throw new HttpsError("not-found", "Target user profile does not exist.");
  }

  const existing = existingSnap.data() as Record<string, unknown>;
  const updates: Record<string, unknown> = {
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (typeof isActive === "boolean") {
    updates.isActive = isActive;
    await auth.updateUser(targetUid, { disabled: !isActive });
  }

  if (role) {
    updates.role = role;
    await auth.setCustomUserClaims(targetUid, { role });
  }

  if (displayName) {
    updates.displayName = displayName;
    await auth.updateUser(targetUid, { displayName });
  }

  if (typeof phone === "string") {
    updates.phone = phone;
  }

  await userRef.update(updates);

  await writeAuditLog({
    actorUid: caller.uid,
    actorEmail: caller.email,
    actorRole: caller.role,
    action: "UPDATE_USER",
    resourceType: "users",
    resourceId: targetUid,
    beforeSummary: {
      isActive: existing.isActive,
      role: existing.role,
      displayName: existing.displayName,
    },
    afterSummary: {
      isActive: typeof isActive === "boolean" ? isActive : existing.isActive,
      role: role ?? existing.role,
      displayName: displayName ?? existing.displayName,
    },
  });

  return { uid: targetUid, updated: true };
});

