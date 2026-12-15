import { useState, useEffect, type KeyboardEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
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
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  MapPin,
  PartyPopper,
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validation/schemas";
import { useAuth, getDefaultDashboardRoute } from "@/features/auth/AuthContext";
import { DEMO_ACCOUNTS } from "@/lib/demo/demoData";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
import {
  FESTIVAL_THEMES,
  type FestivalThemeId,
} from "@/lib/utils/festivalThemes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { SeasonalAmbientOverlay } from "@/components/common/SeasonalAmbientEffect";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/domain";

type LoginValues = z.infer<typeof loginSchema>;

interface RoleShowcaseItem {
  role: UserRole;
  label: string;
  portalName: string;
  tagline: string;
  badge: string;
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
    icon: BookOpen,
    highlights: [
      {
        title: "Subject Attendance",
        detail: "Live shortage alerts and safe-bunk insights.",
        icon: BarChart3,
      },
      {
        title: "Timetable & Exams",
        detail: "Daily schedule, exam halls, and results.",
        icon: CalendarClock,
      },
      {
        title: "Assignments & Fees",
        detail: "Submit work and view fee receipts.",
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
    icon: UserCheck,
    highlights: [
      {
        title: "Atomic Attendance",
        detail: "Mark daily sessions with instant sync.",
        icon: ClipboardCheck,
      },
      {
        title: "Class Analytics",
        detail: "Track low-attendance trends per section.",
        icon: BarChart3,
      },
      {
        title: "Tasks & Notices",
        detail: "Grade uploads and post class updates.",
        icon: CalendarClock,
      },
    ],
  },
  admin: {
    role: "admin",
    label: "Administrator",
    portalName: "Institutional Command Center",
    tagline: "Govern users, academic structures, timetables, fee ledgers, and audit logs cleanly.",
    badge: "Role-Based Governance",
    icon: ShieldCheck,
    highlights: [
      {
        title: "User Provisioning",
        detail: "Manage student and faculty roles securely.",
        icon: ShieldCheck,
      },
      {
        title: "Smart Timetables",
        detail: "Detect room and teacher clashes early.",
        icon: CalendarClock,
      },
      {
        title: "Fees & Compliance",
        detail: "Record payments and view audit trails.",
        icon: BarChart3,
      },
    ],
  },
};

const QUICK_FESTIVAL_PREVIEW_IDS: FestivalThemeId[] = [
  "winter-fest",
  "sankranti",
  "diwali-dasara",
  "spring-ugadi",
  "tech-fest",
  "academic",
];

function getEventCountdownLabel(startIso: string): string {
  try {
    const start = parseISO(startIso);
    const diff = differenceInCalendarDays(start, new Date());
    if (diff < 0) return "Ongoing / Recent";
    if (diff === 0) return "Happening Today";
    if (diff === 1) return "Tomorrow";
    return `In ${diff} days`;
  } catch {
    return "Upcoming";
  }
}

function formatEventDate(startIso: string): string {
  try {
    return format(parseISO(startIso), "EEE, dd MMM yyyy · hh:mm a");
  } catch {
    return startIso;
  }
}

function isValidRole(value: string | null): value is UserRole {
  return value === "student" || value === "teacher" || value === "admin";
}

export function LoginFormView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, collegeSettings, isDemoMode, signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const queryRole = searchParams.get("role");
  const [activeRole, setActiveRole] = useState<UserRole>(
    isValidRole(queryRole) ? queryRole : "student"
  );
  const [selectedDemoUid, setSelectedDemoUid] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [greeting, setGreeting] = useState<string>("Welcome");
  const [activeEventIdx, setActiveEventIdx] = useState(0);
  const [pauseCarousel, setPauseCarousel] = useState(false);

  const {
    theme: festival,
    events: collegeEvents,
    festivalEffectsEnabled,
    toggleFestivalEffects,
    setFestivalThemeOverride,
  } = useSeasonalTheme();
  const festivalId = festival.id;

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
    if (collegeEvents.length <= 1 || pauseCarousel) return;
    const timer = window.setInterval(() => {
      setActiveEventIdx((prev) => (prev + 1) % collegeEvents.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [collegeEvents.length, pauseCarousel]);

  useEffect(() => {
    if (isValidRole(queryRole)) {
      setActiveRole(queryRole);
    }
  }, [queryRole]);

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

  const safeEventIndex =
    collegeEvents.length > 0 ? activeEventIdx % collegeEvents.length : 0;
  const featuredEvent = collegeEvents[safeEventIndex] ?? null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <SeasonalAmbientOverlay />
      {/* Real Campus Photo + Festival Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <img
          src="/images/campus-gecmh.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-center opacity-25 blur-[1.5px] dark:opacity-18"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/65 via-background/85 to-background/95" />
        <div
          className={cn(
            "absolute -left-28 -top-28 h-[28rem] w-[28rem] rounded-full blur-3xl transition-colors duration-700",
            festival.orbPrimaryClass
          )}
        />
        <div
          className={cn(
            "absolute -bottom-32 -right-24 h-[30rem] w-[30rem] rounded-full blur-3xl transition-colors duration-700",
            festival.orbSecondaryClass
          )}
        />
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.045]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* Festive Top Accent Ribbon */}
      <div
        aria-hidden="true"
        className={cn(
          "h-1 w-full bg-gradient-to-r transition-all duration-700",
          festival.topRibbonClass
        )}
      />

      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b bg-card/85 px-4 py-3 backdrop-blur-md sm:px-6">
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

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/">
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Campus Home</span>
            </Link>
          </Button>
          <span
            className={cn(
              "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium md:inline-flex",
              festival.pillClass
            )}
          >
            <span>{festival.motif}</span>
            <span>{festival.seasonTitle}</span>
          </span>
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
                "h-1.5 w-1.5 animate-pulse rounded-full",
                isDemoMode ? "bg-amber-500" : "bg-emerald-500"
              )}
            />
            {isDemoMode ? "Local Preview Mode" : "Supabase Auth Connected"}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleFestivalEffects}
            aria-label={festivalEffectsEnabled ? "Pause seasonal animations" : "Enable seasonal animations"}
            title={festivalEffectsEnabled ? "Pause seasonal animations" : "Enable seasonal animations"}
          >
            <Sparkles
              className={cn(
                "h-4 w-4 transition-colors",
                festivalEffectsEnabled ? "text-primary" : "text-muted-foreground opacity-50"
              )}
            />
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-7 sm:px-6 lg:py-9">
        <div className="grid w-full max-w-6xl items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Showcase: Seasonal Festival Greeting + Live Campus Events + Role Explorer */}
          <section className="space-y-5 lg:col-span-7">
            {/* Festival Celebration Card */}
            <div
              className={cn(
                "relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 shadow-card backdrop-blur-sm transition-all duration-500",
                festival.bannerGradientClass,
                festival.cardGlowClass
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm",
                    festival.pillClass
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {festival.motif} {festival.greeting}
                  </span>
                </div>

                {/* Interactive Festival Mood Switcher */}
                <div
                  aria-label="Preview campus festival themes"
                  className="flex flex-wrap items-center gap-1 rounded-full border bg-card/80 p-0.5 backdrop-blur-sm"
                >
                  {QUICK_FESTIVAL_PREVIEW_IDS.map((id) => {
                    const item = FESTIVAL_THEMES[id];
                    const selected = festivalId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFestivalThemeOverride(id)}
                        title={item.seasonTitle}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium transition-all",
                          selected
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span className="mr-1">{item.motif}</span>
                        <span className="hidden sm:inline">{item.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {greeting} — Welcome to the Unified Campus Portal.
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {festival.subtitle}
              </p>
            </div>

            {/* Live Campus Events Carousel from Supabase PostgreSQL */}
            <div
              onMouseEnter={() => setPauseCarousel(true)}
              onMouseLeave={() => setPauseCarousel(false)}
              className="rounded-2xl border bg-card/90 p-4 shadow-card backdrop-blur-sm transition-all duration-300"
            >
              <div className="flex items-center justify-between gap-2 border-b pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <PartyPopper className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                      Campus Events & Celebrations
                    </h2>
                  </div>
                </div>
                {collegeEvents.length > 1 ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous campus event"
                      onClick={() =>
                        setActiveEventIdx(
                          (prev) => (prev - 1 + collegeEvents.length) % collegeEvents.length
                        )
                      }
                      className="rounded-md border p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next campus event"
                      onClick={() =>
                        setActiveEventIdx((prev) => (prev + 1) % collegeEvents.length)
                      }
                      className="rounded-md border p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>

              {featuredEvent ? (
                <div className="mt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="capitalize">
                        {featuredEvent.category}
                      </Badge>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {getEventCountdownLabel(featuredEvent.startDateTime)}
                      </span>
                    </div>
                    {collegeEvents.length > 1 ? (
                      <div className="flex items-center gap-1">
                        {collegeEvents.map((evt, idx) => (
                          <button
                            key={evt.eventId}
                            type="button"
                            aria-label={`View event ${evt.title}`}
                            onClick={() => setActiveEventIdx(idx)}
                            className={cn(
                              "h-1.5 rounded-full transition-all",
                              idx === safeEventIndex
                                ? "w-5 bg-primary"
                                : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                            )}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {featuredEvent.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {featuredEvent.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-primary" />
                      {formatEventDate(featuredEvent.startDateTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {featuredEvent.venue}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  Sign in to view full department notices, cultural schedules, and academic events.
                </p>
              )}
            </div>

            {/* Interactive Role Switcher & Highlights */}
            <div className="space-y-3">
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

              <div className="rounded-2xl border bg-card/85 p-4 shadow-card backdrop-blur-sm transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <ActiveRoleIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{roleInfo.portalName}</h3>
                      <p className="text-[11px] text-muted-foreground">{roleInfo.badge}</p>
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

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  {roleInfo.highlights.map((highlight) => {
                    const HighlightIcon = highlight.icon;
                    return (
                      <div
                        key={highlight.title}
                        className="group rounded-xl border bg-background/70 p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
                      >
                        <HighlightIcon className="mb-1.5 h-4 w-4 text-primary transition-transform duration-200 group-hover:scale-110" />
                        <p className="text-xs font-semibold text-foreground">{highlight.title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                          {highlight.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Interactive Help Accordion */}
            <div className="rounded-xl border bg-card/65 px-4 py-2.5 text-xs backdrop-blur-sm">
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
                    • Sign in with your institutional <code>@gecmh.ac.in</code> account email.
                  </li>
                  <li>
                    • Your workspace routes automatically based on your verified PostgreSQL role.
                  </li>
                  <li>
                    • Need a reset? Use <strong>Forgot password?</strong> on the sign-in card.
                  </li>
                </ul>
              ) : null}
            </div>
          </section>

          {/* Right Column: Glassmorphic Sign-In Card */}
          <section className="mx-auto w-full max-w-md space-y-4 lg:col-span-5">
            <Card
              className={cn(
                "overflow-hidden border bg-card/95 shadow-elevated backdrop-blur-md transition-all duration-500",
                festival.cardGlowClass
              )}
            >
              <div
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-full bg-gradient-to-r transition-all duration-700",
                  festival.topRibbonClass
                )}
              />
              <CardHeader className="space-y-1.5 pb-4 text-center">
                <div className="mx-auto mb-1 inline-flex items-center gap-1.5 rounded-full border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  <span>{festival.motif}</span>
                  <span>{collegeSettings.shortName} Portal</span>
                </div>
                <CardTitle className="text-xl">Institutional Portal Sign In</CardTitle>
                <CardDescription>
                  Access your Student, Faculty, or Administrator dashboard
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {serverError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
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
                    <div className="group relative">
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
                    <div className="group relative">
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
