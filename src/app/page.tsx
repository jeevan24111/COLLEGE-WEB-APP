"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, getDefaultDashboardRoute } from "@/features/auth/AuthContext";

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
    } else if (!user.isActive) {
      router.replace("/account-disabled");
    } else {
      router.replace(getDefaultDashboardRoute(user.role));
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <p className="text-sm text-muted-foreground">Loading College Web App…</p>
      </div>
    </div>
  );
}

