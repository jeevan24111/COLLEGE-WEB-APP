"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import {
  createFeeRecord,
  getFees,
  getFeeTransactions,
  recordOfflineFeePayment,
} from "@/services/fees/feeService";
import { getStudents } from "@/services/users/userService";
import type { FeeRecord, FeeTransaction } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function AdminFeesView() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { academicYears } = useAcademicReferences();

  const { data: fees = [] } = useQuery({ queryKey: ["fees"], queryFn: () => getFees() });
  const { data: transactions = [] } = useQuery({
    queryKey: ["feeTransactions"],
    queryFn: () => getFeeTransactions(),
  });
  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => getStudents() });

  const [studentUid, setStudentUid] = useState("stu-uid-1");
  const [description, setDescription] = useState("Semester Examination & Lab Fee");
  const [totalAmount, setTotalAmount] = useState("5000");
  const [dueDate, setDueDate] = useState("2026-12-30");

  const [payingFee, setPayingFee] = useState<FeeRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<FeeTransaction["paymentMode"]>("challan");
  const [receiptRef, setReceiptRef] = useState("");
  const [payNotes, setPayNotes] = useState("");

  const handleCreateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const stu = students.find((s) => s.uid === studentUid) ?? students[0];
    if (!stu) return;
    await createFeeRecord(
      {
        student: stu,
        academicYearId: academicYears[0]?.academicYearId ?? "ay-2026-27",
        description: description.trim(),
        totalAmount: Number(totalAmount),
        dueDate,
      },
      user
    );
    await queryClient.invalidateQueries({ queryKey: ["fees"] });
    toast.success(`Fee record created for ${stu.displayName}.`);
  };

  const handleRecordPayment = async () => {
    if (!payingFee || !user) return;
    try {
      await recordOfflineFeePayment(
        {
          feeId: payingFee.feeId,
          amount: Number(payAmount),
          paymentMode: payMode,
          receiptReference: receiptRef.trim(),
          notes: payNotes.trim(),
        },
        user
      );
      await queryClient.invalidateQueries({ queryKey: ["fees"] });
      await queryClient.invalidateQueries({ queryKey: ["feeTransactions"] });
      await queryClient.invalidateQueries({ queryKey: ["auditLogs"] });
      setPayingFee(null);
      setPayAmount("");
      setReceiptRef("");
      setPayNotes("");
      toast.success("Offline payment recorded and balance updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record payment.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Records & Offline Payment Ledger"
        description="Manage student fee assessments and record verified offline receipts (Challan, DD, Bank Transfer, Cash)."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Fees" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Fee Record</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateFee} className="space-y-3">
              <div className="space-y-1">
                <Label>Student</Label>
                <NativeSelect value={studentUid} onChange={(e) => setStudentUid(e.target.value)}>
                  {students.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.usn} — {s.displayName}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Total Amount (₹)</Label>
                  <Input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Due Date</Label>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full">Create Fee Record</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {fees.map((fee) => (
            <Card key={fee.feeId}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      {fee.usn} — {fee.studentName}
                    </CardTitle>
                    <CardDescription>{fee.description} · Due {fee.dueDate}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        fee.status === "paid"
                          ? "success"
                          : fee.status === "partial"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {fee.status.toUpperCase()}
                    </Badge>
                    {fee.balanceAmount > 0 ? (
                      <Button
                        size="sm"
                        onClick={() => {
                          setPayingFee(fee);
                          setPayAmount(String(fee.balanceAmount));
                        }}
                      >
                        Record Payment
                      </Button>
                    ) : null}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-2 text-xs">
                <span>Total: ₹{fee.totalAmount.toLocaleString("en-IN")}</span>
                <span className="text-success">Paid: ₹{fee.paidAmount.toLocaleString("en-IN")}</span>
                <span className="font-semibold">
                  Balance: ₹{fee.balanceAmount.toLocaleString("en-IN")}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Offline Transactions ({transactions.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {transactions.slice(0, 6).map((tx) => (
            <div key={tx.transactionId} className="flex items-center justify-between rounded-md border p-3 text-xs">
              <div>
                <p className="font-semibold">
                  Ref: {tx.receiptReference} · ₹{tx.amount.toLocaleString("en-IN")}
                </p>
                <p className="text-muted-foreground">
                  Mode: {tx.paymentMode.toUpperCase()} · {tx.recordedAt.slice(0, 10)}
                </p>
              </div>
              <Badge variant="outline">Recorded</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={Boolean(payingFee)} onOpenChange={(o) => !o && setPayingFee(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Offline Fee Payment</DialogTitle>
            <DialogDescription>
              {payingFee?.studentName} ({payingFee?.usn}) · Remaining Balance: ₹
              {payingFee?.balanceAmount.toLocaleString("en-IN")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Amount Received (₹)</Label>
              <Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Payment Mode</Label>
              <NativeSelect
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as FeeTransaction["paymentMode"])}
              >
                <option value="challan">Bank Challan</option>
                <option value="dd">Demand Draft (DD)</option>
                <option value="bank_transfer">NEFT / RTGS</option>
                <option value="cash">Cash Counter Receipt</option>
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label>Receipt / Challan Reference</Label>
              <Input
                placeholder="GECMH-CH-2026-0915"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Notes (Optional)</Label>
              <Input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayingFee(null)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Save Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
