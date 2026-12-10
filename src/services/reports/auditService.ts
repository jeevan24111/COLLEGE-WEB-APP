import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { getDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isUsingDemoAdapter } from "@/services/shared/helpers";
import type { AuditLog } from "@/types/domain";

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (isUsingDemoAdapter()) {
    return [...getDemoState().auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const services = getFirebaseServices()!;
  const snap = await getDocs(
    query(collection(services.db, "auditLogs"), orderBy("createdAt", "desc"), limit(100))
  );
  return snap.docs.map((d) => d.data() as AuditLog);
}
