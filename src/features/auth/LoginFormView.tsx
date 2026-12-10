import { useState, useEffect, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  GraduationCap,
  Lock,
  Mail,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  BookOpen,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  CalendarClock,
  BarChart3,
  ClipboardCheck,
  HelpCircle,
  ChevronDown,
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validation/schemas";
import { useAuth, getDefaultDashboardRoute } from "@/features/auth/AuthContext";
import { DEMO_ACCOUNTS } from "@/lib/demo/demoData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/domain";

type LoginValues = z.infer<typeof loginSchema>;

interface RoleShowcaseItem {
  role: UserRole;
  label: string;
  portalName: string;
  tagline: string;
  badge: string;
  accentGradient: string;
  icon: typeof BookOpen;
  highlights: Array<{
    title: string;
    detail: string;
    icon: typeof CalendarClock;
  }>;
}

const ROLE_SHOWCASE: Record<UserRole, RoleShowcaseItem> = {
  student: {
    role: "student",
    label: "Student",
    portalName: "Student Academic Workspace",
    tagline: "Stay on top of attendance thresholds, classes, coursework, and semester results.",
    badge: "75% Attendance Tracker",
    accentGradient: "from-sky-500 via-primary to-cyan-500",
    icon: BookOpen,
    highlights: [
      {
        title: "Subject-Wise Attendance",
        detail: "Live shortage alerts and safe-bunk insights per course.",
        icon: BarChart3,
      },
      {
        title: "Daily Timetable & Exams",
        detail: "Section schedules, upcoming hall tickets, and marks.",
        icon: CalendarClock,
      },
      {
        title: "Assignments & Fee Status",
        detail: "Upload submissions and verify semester fee receipts.",
        icon: ClipboardCheck,
      },
    ],
  },
  teacher: {
    role: "teacher",
    label: "Faculty",
    portalName: "Faculty Teaching Console",
    tagline: "Record class attendance in seconds, manage coursework, and review section progress.",
    badge: "Live Roll-Call Engine",
    accentGradient: "from-indigo-500 via-primary to-violet-500",
    icon: UserCheck,
    highlights: [
      {
        title: "Atomic Attendance Marking",
        detail: "Submit daily sessions with instant summary recalculation.",
        icon: ClipboardCheck,
      },
      {
        title: "Section Rosters & Reports",
        detail: "Spot low-attendance students across assigned classes.",
        icon: BarChart3,
      },
      {
        title: "Assignments & Notices",
        detail: "Publish tasks, review uploads, and post class notices.",
        icon: CalendarClock,
      },
    ],
  },
  admin: {
    role: "admin",
    label: "Administrator",
    portalName: "Institutional Command Center",
    tagline: "Govern users, academic structures, timetables, fee ledgers, and audit logs cleanly.",
    badge: "Role-Based Access Control",
    accentGradient: "from-amber-500 via-primary to-rose-500",
    icon: ShieldCheck,
    highlights: [
      {
        title: "User & Role Provisioning",
        detail: "Manage student, faculty, and admin accounts safely.",
        icon: ShieldCheck,
      },
      {
        title: "Conflict-Free Timetables",
        detail: "Detect teacher, room, and section clashes automatically.",
        icon: CalendarClock,
      },
      {
        title: "Fees, Reports & Audit Trail",
        detail: "Record payments and review institutional compliance logs.",
        icon: BarChart3,
      },
    ],
  },
};

export function LoginFormView() {
  const navigate = useNavigate();
  const { user, collegeSettings, isDemoMode, signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>("student");
  const [selectedDemoUid, setSelectedDemoUid] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [greeting, setGreeting] = useState<string>("Welcome");

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const watchedEmail = form.watch("email");
  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(watchedEmail.trim());
  const roleInfo = ROLE_SHOWCASE[activeRole];
  const ActiveRoleIcon = roleInfo.icon;

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  useEffect(() => {
    if (user && user.isActive) {
      navigate(getDefaultDashboardRoute(user.role), { replace: true });
    }
  }, [user, navigate]);

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      const profile = await signIn(values.email, values.password);
      toast.success(`Welcome back, ${profile.displayName}`);
      navigate(getDefaultDashboardRoute(profile.role), { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to sign in.";
      if (msg === "ACCOUNT_DISABLED") {
        navigate("/account-disabled", { replace: true });
        return;
      }
      setServerError(msg);
    }
  };

  const fillDemoAccount = (
    email: string,
    password: string,
    role?: UserRole,
    uid?: string
  ) => {
    form.setValue("email", email, { shouldValidate: true });
    form.setValue("password", password, { shouldValidate: true });
    if (role) setActiveRole(role);
    if (uid) setSelectedDemoUid(uid);
    setServerError(null);
  };

  const handlePasswordKeyEvent = (event: KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === "function") {
      setCapsLockOn(event.getModifierState("CapsLock"));
    }
  };

  const handleRoleTabClick = (role: UserRole) => {
    setActiveRole(role);
    if (isDemoMode) {
      const match = DEMO_ACCOUNTS.find((acct) => acct.role === role);
      if (match && !watchedEmail.trim()) {
        fillDemoAccount(match.email, match.password, match.role, match.uid);
      }
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-background">
      {/* Subtle interactive ambient background scoped only to the login view */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className={cn(
            "absolute -left-24 -top-24 h-96 w-96 rounded-full blur-3xl transition-colors duration-700",
            activeRole === "student" && "bg-sky-500/15 dark:bg-sky-500/15",
            activeRole === "teacher" && "bg-indigo-500/15 dark:bg-indigo-500/15",
            activeRole === "admin" && "bg-amber-500/15 dark:bg-amber-500/15"
          )}
        />
        <div
          className={cn(
            "absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full blur-3xl transition-colors duration-700",
            activeRole === "student" && "bg-primary/10 dark:bg-primary/15",
            activeRole === "teacher" && "bg-violet-500/10 dark:bg-violet-500/15",
            activeRole === "admin" && "bg-primary/10 dark:bg-primary/15"
          )}
        />
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-card/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-200 hover:scale-105">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight tracking-tight">
              {collegeSettings.collegeName}
            </p>
            <p className="text-xs text-muted-foreground">
              {collegeSettings.city}, {collegeSettings.state}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex",
              isDemoMode
                ? "border-amber-300/70 bg-amber-50/80 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
                : "border-emerald-300/70 bg-emerald-50/80 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200"
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full animate-pulse",
                isDemoMode ? "bg-amber-500" : "bg-emerald-500"
              )}
            />
            {isDemoMode ? "Local Preview Mode" : "Supabase Auth Connected"}
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Interactive Campus & Portal Role Explorer */}
          <section className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border bg-card/80 px-3 py-1 text-xs font-medium text-primary shadow-sm backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{greeting} · Unified Academic Campus</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                One portal for students, faculty, and administration.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                Explore each workspace below to preview its live tools before signing in to your
                institutional account.
              </p>
            </div>

            {/* Interactive Role Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Preview portal roles"
              className="grid grid-cols-3 gap-1.5 rounded-xl border bg-muted/60 p-1 backdrop-blur-sm"
            >
              {(["student", "teacher", "admin"] as const).map((role) => {
                const item = ROLE_SHOWCASE[role];
                const Icon = item.icon;
                const isSelected = activeRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleRoleTabClick(role)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200",
                      isSelected
                        ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                        : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("h-4 w-4", isSelected && "text-primary")} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Dynamic Portal Feature Card */}
            <div className="rounded-2xl border bg-card/85 p-5 shadow-card backdrop-blur-sm transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <ActiveRoleIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">{roleInfo.portalName}</h2>
                    <p className="text-xs text-muted-foreground">{roleInfo.badge}</p>
                  </div>
                </div>
                {isDemoMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      const match = DEMO_ACCOUNTS.find((acct) => acct.role === activeRole);
                      if (match) {
                        fillDemoAccount(match.email, match.password, match.role, match.uid);
                        toast.info(`Loaded ${itemRoleLabel(match.role)} preview credentials`);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    <span>Load {roleInfo.label} Demo</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                ) : null}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {roleInfo.tagline}
              </p>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {roleInfo.highlights.map((highlight) => {
                  const HighlightIcon = highlight.icon;
                  return (
                    <div
                      key={highlight.title}
                      className="group rounded-xl border bg-background/70 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
                    >
                      <HighlightIcon className="mb-2 h-4 w-4 text-primary transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-xs font-semibold text-foreground">{highlight.title}</p>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                        {highlight.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive Collapsible Help Tip */}
            <div className="rounded-xl border bg-card/60 px-4 py-2.5 text-xs backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setHelpOpen((prev) => !prev)}
                aria-expanded={helpOpen}
                className="flex w-full items-center justify-between text-left font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-3.5 w-3.5 text-primary" />
                  <span>First time signing in or changing roles?</span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    helpOpen && "rotate-180"
                  )}
                />
              </button>
              {helpOpen ? (
                <ul className="mt-2.5 space-y-1.5 border-t pt-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  <li>
                    • Use your institutional <code>@gecmh.ac.in</code> email provisioned by the
                    college office.
                  </li>
                  <li>
                    • Your portal view is routed automatically according to your verified role claim.
                  </li>
                  <li>
                    • Need a reset? Select <strong>Forgot password?</strong> on the sign-in card.
                  </li>
                </ul>
              ) : null}
            </div>
          </section>

          {/* Interactive Sign-In Form Column */}
          <section className="mx-auto w-full max-w-md space-y-4 lg:col-span-6">
            <Card className="overflow-hidden border bg-card/95 shadow-elevated backdrop-blur-md">
              <div
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-full bg-gradient-to-r transition-all duration-500",
                  roleInfo.accentGradient
                )}
              />
              <CardHeader className="space-y-1 text-center pb-4">
                <CardTitle className="text-xl">Institutional Portal Sign In</CardTitle>
                <CardDescription>
                  Access your Student, Faculty, or Administrator dashboard
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {serverError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive animate-in fade-in-0 slide-in-from-top-1 duration-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                ) : null}

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="email">Institutional Email</Label>
                      {emailLooksValid ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Valid format
                        </span>
                      ) : null}
                    </div>
                    <div className="relative group">
                      <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="name@gecmh.ac.in"
                        className="pl-9 pr-9 transition-shadow focus-visible:shadow-sm"
                        {...form.register("email")}
                      />
                      {watchedEmail ? (
                        <button
                          type="button"
                          onClick={() => {
                            form.setValue("email", "", { shouldValidate: false });
                            setSelectedDemoUid(null);
                          }}
                          aria-label="Clear email"
                          className="absolute right-2.5 top-2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                    {form.formState.errors.email ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="password">Password</Label>
                        {capsLockOn ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            Caps Lock
                          </span>
                        ) : null}
                      </div>
                      <Link
                        to="/forgot-password"
                        className="text-xs font-medium text-primary transition-colors hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative group">
                      <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        className="pl-9 pr-9 transition-shadow focus-visible:shadow-sm"
                        onKeyUp={handlePasswordKeyEvent}
                        onKeyDown={handlePasswordKeyEvent}
                        {...form.register("password")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
                    className="group w-full gap-2 shadow-sm transition-all duration-200 hover:shadow-md"
                    disabled={form.formState.isSubmitting}
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Signing in…</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </Button>
                </form>

                <p className="text-center text-xs text-muted-foreground">
                  Accounts are provisioned exclusively by the college administration.
                </p>
              </CardContent>
            </Card>

            {isDemoMode ? (
              <Card className="border-amber-300/60 bg-amber-50/75 shadow-sm backdrop-blur-sm dark:border-amber-800/60 dark:bg-amber-950/30">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xs uppercase tracking-wider text-amber-900 dark:text-amber-200">
                      Local Preview Mode — Sample Evaluation Accounts
                    </CardTitle>
                    {selectedDemoUid ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Filled ✓
                      </span>
                    ) : null}
                  </div>
                  <CardDescription className="text-xs text-amber-800 dark:text-amber-300">
                    Click an account to pre-fill credentials, or double-click to sign in right away.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {DEMO_ACCOUNTS.map((acct) => {
                    const isSelected = selectedDemoUid === acct.uid;
                    return (
                      <Button
                        key={acct.uid}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          fillDemoAccount(acct.email, acct.password, acct.role, acct.uid)
                        }
                        onDoubleClick={() => {
                          fillDemoAccount(acct.email, acct.password, acct.role, acct.uid);
                          void form.handleSubmit(onSubmit)();
                        }}
                        className={cn(
                          "w-full justify-between bg-background/85 text-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-background",
                          isSelected &&
                            "border-primary bg-primary/5 ring-1 ring-primary/30 dark:bg-primary/15"
                        )}
                      >
                        <span className="truncate font-medium">{acct.label}</span>
                        <span className="ml-2 shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold capitalize text-muted-foreground">
                          {acct.role}
                        </span>
                      </Button>
                    );
                  })}
                </CardContent>
              </Card>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  );
}

function itemRoleLabel(role: UserRole): string {
  if (role === "teacher") return "Faculty";
  if (role === "admin") return "Administrator";
  return "Student";
}
