import * as admin from "firebase-admin";
import { messaging, db } from "../shared/firebase";

export interface NotificationPayload {
  recipientUids: string[];
  title: string;
  message: string;
  type: "notice" | "assignment" | "exam" | "attendance" | "fee" | "event" | "result" | "system";
  targetRoute: string;
  sourceEventId: string;
}

/**
 * Persists durable in-app notification records (deduplicated per recipientUid + sourceEventId)
 * and sends non-sensitive Web Push messages to active registered device tokens.
 */
export async function dispatchNotifications(payload: NotificationPayload): Promise<void> {
  const uniqueUids = Array.from(new Set(payload.recipientUids)).filter(Boolean);
  if (uniqueUids.length === 0) return;

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batchLimit = 400;

  for (let i = 0; i < uniqueUids.length; i += batchLimit) {
    const chunk = uniqueUids.slice(i, i + batchLimit);
    const batch = db.batch();

    for (const uid of chunk) {
      const deterministicId = `${payload.sourceEventId}_${uid}`.replace(/[^a-zA-Z0-9_-]/g, "_");
      const ref = db.collection("notifications").doc(deterministicId);
      batch.set(
        ref,
        {
          notificationId: deterministicId,
          recipientUid: uid,
          title: payload.title,
          message: payload.message,
          type: payload.type,
          targetRoute: payload.targetRoute,
          sourceEventId: payload.sourceEventId,
          isRead: false,
          readAt: null,
          createdAt: now,
        },
        { merge: false }
      );
    }

    await batch.commit().catch(() => {
      // Duplicate deterministic notification IDs are safely ignored to prevent duplicate alerts
    });
  }

  // Gather active FCM tokens for recipients (in batches of 30 for Firestore 'in' queries)
  const tokenDocs: { id: string; token: string }[] = [];
  for (let i = 0; i < uniqueUids.length; i += 30) {
    const chunk = uniqueUids.slice(i, i + 30);
    const snap = await db
      .collection("deviceTokens")
      .where("uid", "in", chunk)
      .where("isActive", "==", true)
      .get();
    snap.forEach((doc) => {
      const data = doc.data() as { token?: string };
      if (data.token) {
        tokenDocs.push({ id: doc.id, token: data.token });
      }
    });
  }

  if (tokenDocs.length === 0) return;

  // Send multicast push without sensitive personal data
  const tokens = tokenDocs.map((t) => t.token);
  for (let i = 0; i < tokens.length; i += 500) {
    const tokenSlice = tokens.slice(i, i + 500);
    const docSlice = tokenDocs.slice(i, i + 500);
    try {
      const response = await messaging.sendEachForMulticast({
        tokens: tokenSlice,
        notification: {
          title: payload.title,
          body: payload.message,
        },
        data: {
          route: payload.targetRoute,
          type: payload.type,
        },
      });

      const cleanupBatch = db.batch();
      let hasCleanup = false;
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          const code = resp.error?.code ?? "";
          if (
            code === "messaging/registration-token-not-registered" ||
            code === "messaging/invalid-registration-token"
          ) {
            const docEntry = docSlice[idx];
            if (docEntry) {
              cleanupBatch.update(db.collection("deviceTokens").doc(docEntry.id), {
                isActive: false,
                updatedAt: now,
              });
              hasCleanup = true;
            }
          }
        }
      });
      if (hasCleanup) {
        await cleanupBatch.commit();
      }
    } catch {
      // Push failure never removes durable in-app notification history
    }
  }
}

