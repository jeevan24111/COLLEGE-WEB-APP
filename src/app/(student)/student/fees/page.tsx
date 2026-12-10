"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { CreditCard, Info } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { getFees, getFeeTransactions } from "@/services/collegeService";
import type { FeeTransaction } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { DataTable } from "@/components/tables/DataTable";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function StudentFeesPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";

  const { data: fees = [] } = useQuery({
    queryKey: ["fees", uid],
    queryFn: () => getFees(uid),
    enabled: Boolean(uid),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ["feeTransactions", uid],
    queryFn: () => getFeeTransactions(uid),
    enabled: Boolean(uid),
  });

  const totalFees = fees.reduce((s, f) => s + f.totalAmount, 0);
  const totalPaid = fees.reduce((s, f) => s + f.paidAmount, 0);
  const totalBalance = fees.reduce((s, f) => s + f.balanceAmount, 0);

  const txColumns: ColumnDef<FeeTransaction>[] = [
    {
      accessorKey: "recordedAt",
      header: "Date",
      cell: ({ row }) => row.original.recordedAt.slice(0, 10),
    },
    { accessorKey: "receiptReference", header: "Receipt / Challan Ref" },
    {
      accessorKey: "paymentMode",
      header: "Mode",
      cell: ({ row }) => (
        <Badge variant="outline">{row.original.paymentMode.replace("_", " ").toUpperCase()}</Badge>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => `₹${row.original.amount.toLocaleString("en-IN")}`,
    },
    { accessorKey: "notes", header: "Notes" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Summary & Receipts"
        description="Official institutional fee ledger and offline payment history."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Fees" },
        ]}
      />

      <div className="flex items-start gap-2.5 rounded-lg border bg-muted/40 p-3.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          This portal records fee balances and verified offline payments (Challan, DD, Bank Transfer, Cash). Online payment gateway processing is not enabled in this release.
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Assessed Fee" value={`₹${totalFees.toLocaleString("en-IN")}`} icon={CreditCard} />
        <StatCard
          title="Amount Paid"
          value={`₹${totalPaid.toLocaleString("en-IN")}`}
          icon={CreditCard}
          tone="success"
        />
        <StatCard
          title="Remaining Balance"
          value={`₹${totalBalance.toLocaleString("en-IN")}`}
          icon={CreditCard}
          tone={totalBalance > 0 ? "warning" : "success"}
        />
      </div>

      {fees.map((fee) => (
        <Card key={fee.feeId}>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">{fee.description}</CardTitle>
              <Badge
                variant={
                  fee.status === "paid"
                    ? "success"
                    : fee.status === "overdue"
                    ? "destructive"
                    : "warning"
                }
              >
                {fee.status.toUpperCase()}
              </Badge>
            </div>
            <CardDescription>Due Date: {fee.dueDate}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="font-semibold">₹{fee.totalAmount.toLocaleString("en-IN")}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="font-semibold text-success">₹{fee.paidAmount.toLocaleString("en-IN")}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Balance</p>
              <p className="font-semibold text-warning">₹{fee.balanceAmount.toLocaleString("en-IN")}</p>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Payment Receipt History</h2>
        <DataTable
          columns={txColumns}
          data={transactions}
          searchPlaceholder="Search by receipt reference…"
          emptyTitle="No recorded payments yet"
          emptyDescription="Verified offline payment receipts recorded by the accounts office will appear here."
        />
      </div>
    </div>
  );
}

