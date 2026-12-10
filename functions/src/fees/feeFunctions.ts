import * as admin from "firebase-admin";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { db, requireActiveCaller, writeAuditLog } from "../shared/firebase";
import { recordFeePaymentSchema } from "../shared/validation";
import { dispatchNotifications } from "../notifications/dispatcher";

/**
 * Records an offline fee payment (cash, DD, bank transfer, challan) atomically.
 * Online payment gateways are intentionally out of scope.
 */
export const recordOfflineFeePayment = onCall(async (request) => {
  const caller = await requireActiveCaller(request, ["admin"]);
  const parsed = recordFeePaymentSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid fee payment payload.", parsed.error.flatten());
  }

  const { feeId, amount, paymentMode, receiptReference, notes } = parsed.data;
  const feeRef = db.collection("fees").doc(feeId);
  const txDocRef = db.collection("feeTransactions").doc();

  let studentUid = "";
  let beforeSummary: Record<string, unknown> = {};
  let afterSummary: Record<string, unknown> = {};

  await db.runTransaction(async (tx) => {
    const feeSnap = await tx.get(feeRef);
    if (!feeSnap.exists) {
      throw new HttpsError("not-found", "Fee record not found.");
    }

    const fee = feeSnap.data() as {
      studentId: string;
      studentUid: string;
      totalAmount: number;
      paidAmount: number;
      balanceAmount: number;
      status: string;
    };

    if (amount > fee.balanceAmount) {
      throw new HttpsError("invalid-argument", "Payment amount exceeds remaining fee balance.");
    }

    studentUid = fee.studentUid;
    const newPaid = Number((fee.paidAmount + amount).toFixed(2));
    const newBalance = Number(Math.max(0, fee.totalAmount - newPaid).toFixed(2));
    const newStatus = newBalance === 0 ? "paid" : newPaid > 0 ? "partial" : "pending";

    beforeSummary = {
      paidAmount: fee.paidAmount,
      balanceAmount: fee.balanceAmount,
      status: fee.status,
    };
    afterSummary = {
      paidAmount: newPaid,
      balanceAmount: newBalance,
      status: newStatus,
    };

    const now = admin.firestore.FieldValue.serverTimestamp();
    tx.update(feeRef, {
      paidAmount: newPaid,
      balanceAmount: newBalance,
      status: newStatus,
      updatedAt: now,
    });

    tx.set(txDocRef, {
      transactionId: txDocRef.id,
      feeId,
      studentId: fee.studentId,
      studentUid: fee.studentUid,
      amount,
      paymentMode,
      receiptReference,
      notes: notes ?? "",
      recordedBy: caller.uid,
      recordedAt: now,
    });
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorEmail: caller.email,
    actorRole: caller.role,
    action: "RECORD_FEE_PAYMENT",
    resourceType: "fees",
    resourceId: feeId,
    beforeSummary,
    afterSummary,
    reason: `Receipt: ${receiptReference}`,
  });

  if (studentUid) {
    await dispatchNotifications({
      recipientUids: [studentUid],
      title: "Fee Payment Recorded",
      message: `A payment of ₹${amount.toLocaleString("en-IN")} (Receipt: ${receiptReference}) has been recorded.`,
      type: "fee",
      targetRoute: "/student/fees",
      sourceEventId: `fee_tx_${txDocRef.id}`,
    });
  }

  return { transactionId: txDocRef.id, ...afterSummary };
});

