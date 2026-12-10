"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GraduationCap, Lock, Mail, AlertCircle, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validation/schemas";
import { useAuth, getDefaultDashboardRoute } from "@/features/auth/AuthContext";
import { DEMO_ACCOUNTS } from "@/lib/demo/demoData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/common/ThemeToggle";

type LoginValues = z.infer<typeof loginSchema>;

export function LoginFormView() {
  const router = useRouter();
  const { user, collegeSettings, isDemoMode, signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (user && user.isActive) {
      router.replace(getDefaultDashboardRoute(user.role));
    }
  }, [user, router]);

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      const profile = await signIn(values.email, values.password);
      toast.success(`Welcome back, ${profile.displayName}`);
      router.replace(getDefaultDashboardRoute(profile.role));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to sign in.";
      if (msg === "ACCOUNT_DISABLED") {
        router.replace("/account-disabled");
        return;
      }
      setServerError(msg);
    }
  };

  const fillDemoAccount = (email: string, password: string) => {
    form.setValue("email", email, { shouldValidate: true });
    form.setValue("password", password, { shouldValidate: true });
    setServerError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="flex items-center justify-between border-b bg-card px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">{collegeSettings.collegeName}</p>
            <p className="text-xs text-muted-foreground">
              {collegeSettings.city}, {collegeSettings.state}
            </p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-5">
          <Card className="shadow-elevated">
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-xl">Institutional Portal Sign In</CardTitle>
              <CardDescription>
                Access your Student, Faculty, or Administrator dashboard
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {serverError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              ) : null}

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Institutional Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@gecmh.ac.in"
                      className="pl-9"
                      {...form.register("email")}
                    />
                  </div>
                  {form.formState.errors.email ? (
                    <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="pl-9 pr-9"
                      {...form.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.password ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.password.message}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? "Signing in…" : "Sign In"}
                </Button>
              </form>

              <p className="text-center text-xs text-muted-foreground">
                Accounts are provisioned exclusively by the college administration.
              </p>
            </CardContent>
          </Card>

          {isDemoMode ? (
            <Card className="border-amber-300/60 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-wider text-amber-900 dark:text-amber-200">
                  Local Preview Mode — Sample Evaluation Accounts
                </CardTitle>
                <CardDescription className="text-xs text-amber-800 dark:text-amber-300">
                  Firebase Web config is not set in <code>.env.local</code>. Click an account below to pre-fill credentials.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {DEMO_ACCOUNTS.map((acct) => (
                  <Button
                    key={acct.uid}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fillDemoAccount(acct.email, acct.password)}
                    className="w-full justify-between bg-background/80 text-xs"
                  >
                    <span className="truncate font-medium">{acct.label}</span>
                    <span className="text-muted-foreground capitalize">{acct.role}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </main>
    </div>
  );
}
