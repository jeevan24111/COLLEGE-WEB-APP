"use client";

import { RoleGuard } from "@/features/auth/AuthContext";
import { AppShell } from "@/components/layout/AppShell";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}

