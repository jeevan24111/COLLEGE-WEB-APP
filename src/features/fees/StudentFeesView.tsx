import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { CreditCard, Info } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useAcademicReferences } from "@/hooks/useCollegeData";
import { getFees, getFeeTransactions } from "@/services/fees/feeService";
import type { FeeTransaction } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { DataTable } from "@/components/tables/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function StudentFeesView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const [feeFilter, setFeeFilter] = useState<"all" | "current" | "settled">("all");
  const { academicYears, semesters } = useAcademicReferences();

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

  const sortedFees = [...fees].sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const currentFees = sortedFees.filter((f) => f.balanceAmount > 0 || f.status !== "paid");
  const settledFees = sortedFees.filter((f) => f.balanceAmount === 0 && f.status === "paid");

  const visibleFees =
    feeFilter === "current" ? currentFees : feeFilter === "settled" ? settledFees : sortedFees;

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
        title="Fee Summary & History (Old & New)"
        description="Complete institutional fee history across previous settled terms and current/upcoming fee dues."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Fees" },
        ]}
      />

      <div className="flex items-start gap-2.5 rounded-lg border bg-muted/40 p-3.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          All current dues and previously settled academic fee records remain permanently visible here alongside verified offline payment receipts (Challan, DD, Bank Transfer, Cash).
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Assessed (All Terms)"
          value={`₹${totalFees.toLocaleString("en-IN")}`}
          subtitle={`${fees.length} fee statement(s)`}
          icon={CreditCard}
        />
        <StatCard
          title="Total Paid to Date"
          value={`₹${totalPaid.toLocaleString("en-IN")}`}
          subtitle={`${settledFees.length} settled term(s)`}
          icon={CreditCard}
          tone="success"
        />
        <StatCard
          title="Current Balance Due"
          value={`₹${totalBalance.toLocaleString("en-IN")}`}
          subtitle={`${currentFees.length} pending item(s)`}
          icon={CreditCard}
          tone={totalBalance > 0 ? "warning" : "success"}
        />
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Fee Statements</h2>
          <Tabs value={feeFilter} onValueChange={(v) => setFeeFilter(v as typeof feeFilter)}>
            <TabsList>
              <TabsTrigger value="all">All ({sortedFees.length})</TabsTrigger>
              <TabsTrigger value="current">New / Due ({currentFees.length})</TabsTrigger>
              <TabsTrigger value="settled">Old / Paid ({settledFees.length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {visibleFees.length === 0 ? (
          <EmptyState
            title="No fee records in this view"
            description="Switch tabs above to inspect all previous settled fees or upcoming fee statements."
            icon={CreditCard}
          />
        ) : (
          <div className="space-y-3">
            {visibleFees.map((fee) => {
              const ayLabel =
                academicYears.find((y) => y.academicYearId === fee.academicYearId)?.label ??
                fee.academicYearId;
              const semLabel =
                semesters.find((s) => s.semesterId === fee.semesterId)?.label ?? fee.semesterId;
              return (
                <Card key={fee.feeId}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-1">
                        <CardTitle className="text-base">{fee.description}</CardTitle>
                        <CardDescription>
                          {ayLabel} · {semLabel} · Due Date: {fee.dueDate}
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          fee.status === "paid"
                            ? "success"
                            : fee.status === "overdue"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {fee.status === "paid" ? "PAID (SETTLED)" : fee.status.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="font-semibold">₹{fee.totalAmount.toLocaleString("en-IN")}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Paid</p>
                      <p className="font-semibold text-success">
                        ₹{fee.paidAmount.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Balance</p>
                      <p
                        className={
                          fee.balanceAmount > 0
                            ? "font-semibold text-warning"
                            : "font-semibold text-muted-foreground"
                        }
                      >
                        ₹{fee.balanceAmount.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Complete Payment Receipt History</h2>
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
