import { Link } from "react-router-dom";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Cpu,
  GraduationCap,
  Layers,
  LogIn,
  Mail,
  MapPin,
  PartyPopper,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
  Zap,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { SeasonalAmbientOverlay } from "@/components/common/SeasonalAmbientEffect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types/domain";

interface PortalLoginOption {
  role: UserRole;
  title: string;
  subtitle: string;
  badge: string;
  ctaLabel: string;
  icon: typeof BookOpen;
  accentClass: string;
  features: string[];
}

const PORTAL_LOGIN_OPTIONS: PortalLoginOption[] = [
  {
    role: "student",
    title: "Student Portal",
    subtitle: "Access your VTU academic journey, live attendance %, timetable, coursework & fees.",
    badge: "Students · USN Login",
    ctaLabel: "Login as Student",
    icon: BookOpen,
    accentClass: "border-primary/25 bg-primary/10 text-primary dark:text-sky-300",
    features: [
      "Subject-wise attendance & 75% shortage indicator",
      "Daily section timetable, exams & published results",
      "Assignment uploads, notices & fee receipts",
    ],
  },
  {
    role: "teacher",
    title: "Faculty Console",
    subtitle: "Record daily class sessions, review rosters, monitor shortages & evaluate submissions.",
    badge: "Faculty · Staff ID",
    ctaLabel: "Login as Faculty",
    icon: UserCheck,
    accentClass: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    features: [
      "Idempotent roll-call sheet with bulk Present/Absent",
      "Assigned sections roster & attendance trend reports",
      "Issue assignments, grade submissions & post notices",
    ],
  },
  {
    role: "admin",
    title: "Administrator Console",
    subtitle: "Manage users, bulk CSV student admissions, courses, timetables, fees & audit logs.",
    badge: "Admin · Governance",
    ctaLabel: "Login as Administrator",
    icon: ShieldCheck,
    accentClass: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    features: [
      "User provisioning & bulk CSV student onboarding",
      "Department, semester, section & clash-free timetables",
      "Fee payment receipts, campus events & immutable logs",
    ],
  },
];

const DEPARTMENTS_SHOWCASE = [
  {
    code: "CSE",
    name: "Computer Science & Engineering",
    detail: "Algorithms, AI/ML Systems, Cloud Computing & Software Engineering Labs.",
    icon: Cpu,
  },
  {
    code: "ECE",
    name: "Electronics & Communication",
    detail: "VLSI Design, Embedded Controllers, Signal Processing & IoT Research.",
    icon: Layers,
  },
  {
    code: "EEE",
    name: "Electrical & Electronics Engineering",
    detail: "Power Systems, Control Engineering, Smart Grids & Renewable Drives.",
    icon: Zap,
  },
  {
    code: "AI & DS",
    name: "Artificial Intelligence & Data Science",
    detail: "Machine Learning, Deep Neural Networks, Big Data Analytics & NLP.",
    icon: Sparkles,
  },
  {
    code: "ME",
    name: "Mechanical Engineering",
    detail: "CAD/CAM Manufacturing, Thermal Systems, Robotics & Material Testing.",
    icon: Wrench,
  },
  {
    code: "CV",
    name: "Civil Engineering",
    detail: "Structural Analysis, Geotechnical Labs & Sustainable Infrastructure.",
    icon: Building2,
  },
];

function formatCountdown(startIso: string): string {
  try {
    const diff = differenceInCalendarDays(parseISO(startIso), new Date());
    if (diff < 0) return "Recent / Active";
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    return `In ${diff} days`;
  } catch {
    return "Upcoming";
  }
}

export function CollegeLandingView() {
  const { collegeSettings } = useAuth();
  const {
    theme,
    events,
    upcomingEvent,
    festivalEffectsEnabled,
    toggleFestivalEffects,
  } = useSeasonalTheme();

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <SeasonalAmbientOverlay />
      {/* Real GEC Mosalehosahalli Campus Backdrop Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <img
          src="/images/campus-gecmh.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-center opacity-25 blur-[1px] dark:opacity-18"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/65 via-background/85 to-background/95" />
      </div>

      {/* Subtle festive seasonal ribbon */}
      <div
        aria-hidden="true"
        className={cn(
          "h-1 w-full bg-gradient-to-r transition-all duration-700",
          theme.topRibbonClass
        )}
      />

      {/* Sticky Campus Header — Always shows prominent Login right at top-left */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Button asChild size="sm" className="shrink-0 shadow-sm">
              <Link to="/login">
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Link>
            </Button>
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/images/college-emblem.svg"
                alt={`${collegeSettings.shortName} crest`}
                className="h-9 w-9 shrink-0 rounded-full ring-2 ring-primary/15"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight sm:text-base">
                  {collegeSettings.collegeName}
                </p>
                <p className="hidden sm:block truncate text-[11px] text-muted-foreground">
                  {collegeSettings.city}, {collegeSettings.state} · Affiliated to VTU, Belagavi
                </p>
              </div>
            </Link>
          </div>

          <nav aria-label="Campus landing sections" className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <button
              type="button"
              onClick={() => scrollToSection("campus-overview")}
              className="transition-colors hover:text-foreground"
            >
              Campus & Programs
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("campus-events")}
              className="transition-colors hover:text-foreground"
            >
              Events
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("login-options")}
              className="transition-colors hover:text-foreground"
            >
              Portal Login
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                "hidden xl:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
                theme.pillClass
              )}
            >
              <span>{theme.motif}</span>
              <span>{theme.shortLabel}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleFestivalEffects}
              aria-label={festivalEffectsEnabled ? "Pause seasonal effects" : "Enable seasonal effects"}
              title={festivalEffectsEnabled ? "Pause seasonal effects" : "Enable seasonal effects"}
            >
              <Sparkles
                className={cn(
                  "h-4 w-4",
                  festivalEffectsEnabled ? "text-primary" : "text-muted-foreground opacity-50"
                )}
              />
            </Button>
            <ThemeToggle />
            <Button
              type="button"
              size="sm"
              onClick={() => scrollToSection("login-options")}
              className="hidden sm:inline-flex"
            >
              Login Options
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-20">
        {/* Hero Showcase featuring GEC Mosalehosahalli Campus Photograph */}
        <section className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-8">
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-slate-950 shadow-elevated">
            <div className="relative w-full">
              {/* Atmospheric full-bleed campus background */}
              <img
                src="/images/campus-gecmh.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-[55%_45%] blur-[1px]"
              />
              {/* Atmospheric gradient scrim so both campus backdrop and foreground copy look crisp */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/75 to-blue-950/75"
              />

              {/* Hero Foreground Split Layout */}
              <div className="relative z-10 flex flex-col justify-between gap-8 p-6 sm:p-10 lg:p-12">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/55 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                    <GraduationCap className="h-3.5 w-3.5 text-sky-300" />
                    <span>AICTE Approved · Affiliated to VTU Belagavi · Est. Campus</span>
                  </div>

                  {upcomingEvent ? (
                    <button
                      type="button"
                      onClick={() => scrollToSection("campus-events")}
                      className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/55 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-slate-900/75"
                    >
                      <span>{theme.motif}</span>
                      <span>
                        Next: {upcomingEvent.title.split("—")[0]?.trim()} ({formatCountdown(upcomingEvent.startDateTime)})
                      </span>
                    </button>
                  ) : null}
                </div>

                <div className="grid items-center gap-8 lg:grid-cols-12">
                  <div className="space-y-5 lg:col-span-7">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                        {collegeSettings.shortName} · Unified Digital Campus
                      </p>
                      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                        Empowering Engineering Talent in the Heart of Hassan.
                      </h1>
                      <p className="max-w-2xl text-sm text-slate-200/95 sm:text-base leading-relaxed">
                        Welcome to{" "}
                        <span className="font-semibold text-white">
                          {collegeSettings.collegeName}
                        </span>
                        . Explore our campus, department programs, upcoming symposiums, and unified
                        digital portal for students, faculty, and administration.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        size="lg"
                        onClick={() => scrollToSection("login-options")}
                        className="bg-primary text-white hover:bg-primary/90 shadow-lg"
                      >
                        Continue to Portal Login
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="lg"
                        variant="outline"
                        onClick={() => scrollToSection("campus-overview")}
                        className="border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
                      >
                        Explore Campus & Facilities
                      </Button>
                    </div>
                  </div>

                  {/* Framed Authentic Campus Photo Card */}
                  <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-2xl border border-white/20 bg-slate-950/60 p-2.5 shadow-2xl backdrop-blur-md">
                      <div className="overflow-hidden rounded-xl border border-white/10">
                        <img
                          src="/images/campus-gecmh.jpg"
                          alt="Government Engineering College, Mosalehosahalli Main Building"
                          className="aspect-[4/3] w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                        />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2 px-1 text-xs text-slate-200">
                        <span className="font-medium truncate">
                          Main Academic Block · Mosalehosahalli
                        </span>
                        <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-sky-300">
                          Campus Photo
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Institutional Stats Strip */}
            <div className="grid grid-cols-2 divide-x divide-y divide-white/10 border-t border-white/10 bg-slate-950/90 text-white sm:grid-cols-4 sm:divide-y-0">
              <div className="px-5 py-3.5">
                <p className="text-lg font-bold tracking-tight text-sky-300">6 B.E. Branches</p>
                <p className="text-xs text-slate-300">CSE · ECE · EEE · AI &amp; DS · ME · CV</p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-lg font-bold tracking-tight text-emerald-300">
                  {collegeSettings.attendanceThreshold}% Norm
                </p>
                <p className="text-xs text-slate-300">Real-time VTU Attendance Tracking</p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-lg font-bold tracking-tight text-amber-300">3 Unified Portals</p>
                <p className="text-xs text-slate-300">Student, Faculty & Administration</p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-lg font-bold tracking-tight text-white">Hassan Campus</p>
                <p className="text-xs text-slate-300">Mosalehosahalli, Karnataka {collegeSettings.pincode}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Campus Life, Departments & Events Showcase */}
        <section
          id="campus-overview"
          className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Academic Excellence + Photo Card */}
            <Card className="overflow-hidden lg:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-xl">Academic Ecosystem & Campus Highlights</CardTitle>
                    <CardDescription>
                      Built to connect classrooms, laboratories, examinations, and campus governance seamlessly
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="font-medium">
                    Semester Portal · 2026–27
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                {DEPARTMENTS_SHOWCASE.map((dept) => {
                  const Icon = dept.icon;
                  return (
                    <div
                      key={dept.code}
                      className="flex items-start gap-3.5 rounded-xl border border-border/80 bg-background/50 p-4 transition-colors hover:border-primary/30"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:text-sky-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-primary dark:text-sky-300">
                            {dept.code}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-foreground">{dept.name}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {dept.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Live Campus Events Card */}
            <Card id="campus-events" className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <PartyPopper className="h-5 w-5 text-primary" />
                  Campus Calendar & Events
                </CardTitle>
                <CardDescription>
                  {theme.seasonTitle} · Celebrations, symposiums & student activities
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                {events.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
                    Upcoming institutional events and cultural schedules will appear here.
                  </div>
                ) : (
                  events.slice(0, 3).map((ev) => (
                    <div
                      key={ev.eventId}
                      className="rounded-xl border border-border/80 bg-background/50 p-3.5 transition-colors hover:border-primary/25"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold leading-snug text-foreground">
                          {ev.title}
                        </p>
                        <Badge variant="secondary" className="shrink-0 text-[10px]">
                          {formatCountdown(ev.startDateTime)}
                        </Badge>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          {(() => {
                            try {
                              return format(parseISO(ev.startDateTime), "dd MMM yyyy · hh:mm a");
                            } catch {
                              return ev.startDateTime;
                            }
                          })()}
                        </span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{ev.venue}</span>
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* 3-Pillar Campus Platform Highlights */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-card">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Live Attendance & Alerts</p>
                <p className="text-xs text-muted-foreground">
                  Automatic 75% eligibility tracking per subject
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-card">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:text-sky-300">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Examinations & Results</p>
                <p className="text-xs text-muted-foreground">
                  Hall tickets, internal marks & SGPA/CGPA transcripts
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-card">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Role-Isolated Governance</p>
                <p className="text-xs text-muted-foreground">
                  PostgreSQL RLS-secured Student, Faculty & Admin access
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Login Options Section */}
        <section
          id="login-options"
          className="mx-auto max-w-7xl px-4 pt-6 pb-14 sm:px-6 lg:px-8"
        >
          <div className="mb-8 flex flex-col gap-2 text-center">
            <span className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary dark:text-sky-300">
              Unified Portal Access
            </span>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Choose Your Login Portal
            </h2>
            <p className="mx-auto max-w-2xl text-sm text-muted-foreground">
              Select your institutional role below to sign in with your GEC Mosalehosahalli credentials
              and enter your workspace.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PORTAL_LOGIN_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <Card
                  key={option.role}
                  className="group flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-xl border",
                          option.accentClass
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline" className="text-[11px]">
                        {option.badge}
                      </Badge>
                    </div>
                    <CardTitle className="pt-3 text-xl">{option.title}</CardTitle>
                    <CardDescription className="leading-relaxed">{option.subtitle}</CardDescription>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col justify-between gap-5">
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      {option.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <Button asChild className="w-full" size="lg">
                      <Link to={`/login?role=${option.role}`}>
                        {option.ctaLabel}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Direct login & password help strip */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-xl border border-border/80 bg-card/75 px-5 py-4 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Already have your institutional email & password, or need to reset your password?
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button asChild variant="outline" size="sm">
                <Link to="/forgot-password">Forgot Password</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/login">Open Sign-In Form</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Institutional Footer */}
      <footer className="border-t border-border/80 bg-card/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-semibold text-foreground">{collegeSettings.collegeName}</p>
            <p>
              {collegeSettings.address}, {collegeSettings.city}, {collegeSettings.state} –{" "}
              {collegeSettings.pincode}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary" />
              {collegeSettings.phone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-primary" />
              {collegeSettings.email}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
