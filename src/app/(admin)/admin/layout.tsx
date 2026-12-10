"use client";

import { RoleGuard } from "@/features/auth/AuthContext";
import { AppShell } from "@/components/layout/AppShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}

