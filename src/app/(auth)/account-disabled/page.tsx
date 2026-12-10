"use client";

import Link from "next/link";
import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/AuthContext";

export default function AccountDisabledPage() {
  const { collegeSettings, signOut } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center shadow-elevated">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-warning/15 text-warning">
            <UserX className="h-6 w-6" />
          </div>
          <CardTitle>Account Deactivated</CardTitle>
          <CardDescription>
            Your portal access has been deactivated by the institution administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Contact {collegeSettings.collegeName} office at{" "}
            <span className="font-medium text-foreground">{collegeSettings.email}</span> or{" "}
            <span className="font-medium text-foreground">{collegeSettings.phone}</span> to request reactivation.
          </p>
          <div className="flex flex-col gap-2">
            <Button asChild variant="outline" onClick={() => signOut()}>
              <Link href="/login">Return to Sign In</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

