"use client";

import { RoleGuard } from "@/features/auth/AuthContext";
import { AppShell } from "@/components/layout/AppShell";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}

