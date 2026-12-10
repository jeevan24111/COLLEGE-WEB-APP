import { getDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import { isUsingDemoAdapter, mapRowToDomain } from "@/services/shared/helpers";
import type { AuditLog } from "@/types/domain";

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (isUsingDemoAdapter()) {
    return [...getDemoState().auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const supabase = getSupabaseClient()!;
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapRowToDomain<AuditLog>(row as Record<string, unknown>));
}
