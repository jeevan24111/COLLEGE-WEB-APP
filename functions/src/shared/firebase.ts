import * as admin from "firebase-admin";
import { HttpsError, CallableRequest } from "firebase-functions/v2/https";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const auth = admin.auth();
export const messaging = admin.messaging();

export type UserRole = "student" | "teacher" | "admin";

export interface CallerContext {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
}

export async function requireActiveCaller(
  request: CallableRequest<unknown>,
  allowedRoles?: UserRole[]
): Promise<CallerContext> {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication is required.");
  }

  const uid = request.auth.uid;
  const userSnap = await db.collection("users").doc(uid).get();
  if (!userSnap.exists) {
    throw new HttpsError("permission-denied", "User profile not found.");
  }

  const userData = userSnap.data() as {
    role?: UserRole;
    isActive?: boolean;
    email?: string;
    displayName?: string;
  };

  if (!userData.isActive) {
    throw new HttpsError("permission-denied", "Your account is deactivated.");
  }

  const role = userData.role;
  if (!role || (allowedRoles && !allowedRoles.includes(role))) {
    throw new HttpsError("permission-denied", "Insufficient permissions for this operation.");
  }

  return {
    uid,
    email: userData.email ?? request.auth.token.email ?? "",
    role,
    displayName: userData.displayName ?? "User",
  };
}

export async function writeAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  resourceType: string;
  resourceId: string;
  beforeSummary?: Record<string, unknown> | null;
  afterSummary?: Record<string, unknown> | null;
  reason?: string;
}): Promise<void> {
  await db.collection("auditLogs").add({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: params.action,
    resourceType: params.resourceType,
    resourceId: params.resourceId,
    beforeSummary: params.beforeSummary ?? null,
    afterSummary: params.afterSummary ?? null,
    reason: params.reason ?? null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
}

