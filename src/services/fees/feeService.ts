import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  upsertTableRow,
} from "@/services/shared/helpers";
import type { FeeRecord, FeeTransaction, StudentRecord, UserProfile } from "@/types/domain";

export async function getFees(studentUid?: string): Promise<FeeRecord[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().fees;
    return studentUid ? list.filter((f) => f.studentUid === studentUid) : list;
  }
  const supabase = getSupabaseClient()!;
  let query = supabase.from("fees").select("*");
  if (studentUid) query = query.eq("student_uid", studentUid);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const mapped = mapRowToDomain<FeeRecord>(row as Record<string, unknown>);
    return {
      ...mapped,
      totalAmount: Number(mapped.totalAmount),
      paidAmount: Number(mapped.paidAmount),
      balanceAmount: Number(mapped.balanceAmount),
    };
  });
}

export async function getFeeTransactions(studentUid?: string): Promise<FeeTransaction[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().feeTransactions;
    return studentUid ? list.filter((t) => t.studentUid === studentUid) : list;
  }
  const supabase = getSupabaseClient()!;
  let query = supabase.from("fee_transactions").select("*").order("recorded_at", { ascending: false });
  if (studentUid) query = query.eq("student_uid", studentUid);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const mapped = mapRowToDomain<FeeTransaction>(row as Record<string, unknown>);
    return {
      ...mapped,
      amount: Number(mapped.amount),
    };
  });
}

export async function createFeeRecord(
  input: {
    student: StudentRecord;
    academicYearId: string;
    description: string;
    totalAmount: number;
    dueDate: string;
  },
  actor: UserProfile
): Promise<FeeRecord> {
  const feeId = randomId("fee");
  const now = nowIso();
  const record: FeeRecord = {
    feeId,
    studentId: input.student.studentId,
    studentUid: input.student.uid,
    usn: input.student.usn,
    studentName: input.student.displayName,
    academicYearId: input.academicYearId,
    semesterId: input.student.semesterId,
    description: input.description,
    totalAmount: input.totalAmount,
    paidAmount: 0,
    balanceAmount: input.totalAmount,
    dueDate: input.dueDate,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.fees.unshift(record);
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "CREATE_FEE_RECORD",
        resourceType: "fees",
        resourceId: feeId,
        afterSummary: { usn: input.student.usn, totalAmount: input.totalAmount },
        createdAt: now,
      });
      return s;
    });
    return record;
  }
  return upsertTableRow<FeeRecord>(
    "fees",
    record as unknown as Record<string, unknown>,
    "fee_id"
  );
}

export async function recordOfflineFeePayment(
  input: {
    feeId: string;
    amount: number;
    paymentMode: FeeTransaction["paymentMode"];
    receiptReference: string;
    notes?: string;
  },
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const fee = s.fees.find((f) => f.feeId === input.feeId);
      if (!fee) throw new Error("Fee record not found.");
      if (input.amount > fee.balanceAmount) {
        throw new Error("Payment amount exceeds remaining fee balance.");
      }

      const now = nowIso();
      const newPaid = Number((fee.paidAmount + input.amount).toFixed(2));
      const newBalance = Number(Math.max(0, fee.totalAmount - newPaid).toFixed(2));
      const newStatus = newBalance === 0 ? "paid" : newPaid > 0 ? "partial" : "pending";

      s.fees = s.fees.map((f) =>
        f.feeId === input.feeId
          ? { ...f, paidAmount: newPaid, balanceAmount: newBalance, status: newStatus, updatedAt: now }
          : f
      );
      s.feeTransactions.unshift({
        transactionId: randomId("ftx"),
        feeId: fee.feeId,
        studentId: fee.studentId,
        studentUid: fee.studentUid,
        amount: input.amount,
        paymentMode: input.paymentMode,
        recordedAt: now,
        recordedBy: actor.uid,
        receiptReference: input.receiptReference,
        notes: input.notes ?? "",
      });
      s.notifications.unshift({
        notificationId: randomId("notif"),
        recipientUid: fee.studentUid,
        title: "Fee Payment Recorded",
        message: `Offline payment of ₹${input.amount.toLocaleString("en-IN")} recorded (Ref: ${input.receiptReference}).`,
        type: "fee",
        targetRoute: "/student/fees",
        createdAt: now,
        isRead: false,
      });
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "RECORD_FEE_PAYMENT",
        resourceType: "fees",
        resourceId: fee.feeId,
        beforeSummary: { paidAmount: fee.paidAmount, balanceAmount: fee.balanceAmount },
        afterSummary: { paidAmount: newPaid, balanceAmount: newBalance },
        reason: `Receipt: ${input.receiptReference}`,
        createdAt: now,
      });
      return s;
    });
    return;
  }

  const supabase = getSupabaseClient()!;
  const { error } = await supabase.rpc("record_offline_fee_payment", {
    p_fee_id: input.feeId,
    p_amount: input.amount,
    p_payment_mode: input.paymentMode,
    p_receipt_reference: input.receiptReference,
    p_notes: input.notes ?? "",
  });
  if (error) throw new Error(error.message);
}
