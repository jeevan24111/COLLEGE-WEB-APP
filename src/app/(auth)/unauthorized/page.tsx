"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth, getDefaultDashboardRoute } from "@/features/auth/AuthContext";

export default function UnauthorizedPage() {
  const { user, signOut } = useAuth();
  const fallbackHref = user ? getDefaultDashboardRoute(user.role) : "/login";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center shadow-elevated">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle>Access Denied</CardTitle>
          <CardDescription>
            Your account does not have permission to view this portal or resource.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button asChild>
            <Link href={fallbackHref}>Go to Authorized Dashboard</Link>
          </Button>
          {user ? (
            <Button variant="outline" onClick={() => signOut()}>
              Sign Out
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

