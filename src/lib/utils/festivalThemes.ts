import { differenceInCalendarDays, parseISO } from "date-fns";
import type { CollegeEvent } from "@/types/domain";

export type FestivalThemeId =
  | "winter-fest"
  | "sankranti"
  | "republic"
  | "spring-ugadi"
  | "independence"
  | "teachers-day"
  | "diwali-dasara"
  | "tech-fest"
  | "academic";

export type ParticleShape =
  | "snowflake"
  | "lantern"
  | "petal"
  | "tricolor"
  | "kite"
  | "spark"
  | "star";

export interface FestivalTheme {
  id: FestivalThemeId;
  shortLabel: string;
  seasonTitle: string;
  greeting: string;
  subtitle: string;
  motif: string;
  particleShape: ParticleShape;
  particleDirection: "fall" | "rise";
  particleColors: [string, string, string];
  pillClass: string;
  topRibbonClass: string;
  orbPrimaryClass: string;
  orbSecondaryClass: string;
  cardGlowClass: string;
  bannerGradientClass: string;
}

export const FESTIVAL_THEMES: Record<FestivalThemeId, FestivalTheme> = {
  "winter-fest": {
    id: "winter-fest",
    shortLabel: "Christmas",
    seasonTitle: "Christmas & Winter Campus Fest",
    greeting: "Merry Christmas · Winter Campus Fest",
    subtitle:
      "Warm holiday cheer across campus as students and faculty celebrate Christmas and year-end symposiums.",
    motif: "🎄",
    particleShape: "snowflake",
    particleDirection: "fall",
    particleColors: ["#0ea5e9", "#10b981", "#f59e0b"],
    pillClass:
      "border-emerald-300/70 bg-emerald-50/90 text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200",
    topRibbonClass: "from-emerald-500 via-rose-500 to-amber-400",
    orbPrimaryClass: "bg-emerald-500/15 dark:bg-emerald-400/20",
    orbSecondaryClass: "bg-rose-500/12 dark:bg-rose-400/15",
    cardGlowClass: "ring-1 ring-emerald-500/20 dark:ring-emerald-400/25",
    bannerGradientClass:
      "from-emerald-500/12 via-sky-500/10 to-rose-500/10 dark:from-emerald-500/20 dark:via-sky-500/15 dark:to-rose-500/15",
  },
  sankranti: {
    id: "sankranti",
    shortLabel: "Sankranti",
    seasonTitle: "Makara Sankranti Harvest Season",
    greeting: "Happy Makara Sankranti · Festival of Harvest",
    subtitle:
      "Celebrating new beginnings, bright skies, and joyful traditions across campus.",
    motif: "🪁",
    particleShape: "kite",
    particleDirection: "rise",
    particleColors: ["#f59e0b", "#fb923c", "#0284c7"],
    pillClass:
      "border-amber-300/70 bg-amber-50/90 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200",
    topRibbonClass: "from-amber-500 via-orange-500 to-sky-500",
    orbPrimaryClass: "bg-amber-500/20 dark:bg-amber-500/20",
    orbSecondaryClass: "bg-orange-400/15 dark:bg-orange-500/15",
    cardGlowClass: "ring-1 ring-amber-500/25 dark:ring-amber-400/25",
    bannerGradientClass:
      "from-amber-500/15 via-orange-500/10 to-sky-500/10 dark:from-amber-500/20 dark:via-orange-500/15 dark:to-sky-500/15",
  },
  republic: {
    id: "republic",
    shortLabel: "Republic Day",
    seasonTitle: "Republic Day Campus Pride",
    greeting: "Happy Republic Day · Unity in Knowledge",
    subtitle: "Honoring constitutional values, civic duty, and academic excellence.",
    motif: "🇮🇳",
    particleShape: "tricolor",
    particleDirection: "fall",
    particleColors: ["#f97316", "#2563eb", "#16a34a"],
    pillClass:
      "border-orange-300/70 bg-orange-50/85 text-orange-900 dark:border-orange-700/70 dark:bg-orange-950/60 dark:text-orange-200",
    topRibbonClass: "from-orange-500 via-slate-200 to-emerald-600",
    orbPrimaryClass: "bg-orange-500/15 dark:bg-orange-500/15",
    orbSecondaryClass: "bg-emerald-500/15 dark:bg-emerald-500/15",
    cardGlowClass: "ring-1 ring-orange-500/20 dark:ring-orange-400/25",
    bannerGradientClass:
      "from-orange-500/12 via-blue-500/10 to-emerald-500/12 dark:from-orange-500/20 dark:via-blue-500/15 dark:to-emerald-500/20",
  },
  "spring-ugadi": {
    id: "spring-ugadi",
    shortLabel: "Ugadi & Spring",
    seasonTitle: "Ugadi & Spring Cultural Season",
    greeting: "Happy Ugadi & Spring Semester",
    subtitle:
      "Fresh energy, campus arts fests, and vibrant colours of the spring term.",
    motif: "🌸",
    particleShape: "petal",
    particleDirection: "fall",
    particleColors: ["#ec4899", "#f43f5e", "#f59e0b"],
    pillClass:
      "border-fuchsia-300/70 bg-fuchsia-50/85 text-fuchsia-900 dark:border-fuchsia-700/70 dark:bg-fuchsia-950/60 dark:text-fuchsia-200",
    topRibbonClass: "from-fuchsia-500 via-rose-500 to-amber-400",
    orbPrimaryClass: "bg-fuchsia-500/15 dark:bg-fuchsia-500/15",
    orbSecondaryClass: "bg-rose-500/15 dark:bg-rose-500/15",
    cardGlowClass: "ring-1 ring-fuchsia-500/20 dark:ring-fuchsia-400/25",
    bannerGradientClass:
      "from-fuchsia-500/12 via-rose-500/10 to-amber-500/10 dark:from-fuchsia-500/20 dark:via-rose-500/15 dark:to-amber-500/15",
  },
  independence: {
    id: "independence",
    shortLabel: "Independence",
    seasonTitle: "Independence Day Celebration",
    greeting: "Happy Independence Day",
    subtitle: "Celebrating innovation, youth leadership, and national spirit at GEC.",
    motif: "🇮🇳",
    particleShape: "tricolor",
    particleDirection: "fall",
    particleColors: ["#f97316", "#2563eb", "#16a34a"],
    pillClass:
      "border-emerald-300/70 bg-emerald-50/85 text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200",
    topRibbonClass: "from-orange-500 via-slate-100 to-emerald-600",
    orbPrimaryClass: "bg-orange-500/15 dark:bg-orange-500/15",
    orbSecondaryClass: "bg-emerald-500/15 dark:bg-emerald-500/15",
    cardGlowClass: "ring-1 ring-emerald-500/20 dark:ring-emerald-400/25",
    bannerGradientClass:
      "from-orange-500/12 via-sky-500/10 to-emerald-500/12 dark:from-orange-500/20 dark:via-sky-500/15 dark:to-emerald-500/20",
  },
  "teachers-day": {
    id: "teachers-day",
    shortLabel: "Engineers' Day",
    seasonTitle: "Teachers' & Engineers' Day Tribute",
    greeting: "Happy Teachers' & Engineers' Day",
    subtitle: "Honoring mentors and Visvesvaraya's legacy of engineering excellence.",
    motif: "🎓",
    particleShape: "star",
    particleDirection: "rise",
    particleColors: ["#6366f1", "#3b82f6", "#f59e0b"],
    pillClass:
      "border-indigo-300/70 bg-indigo-50/85 text-indigo-900 dark:border-indigo-700/70 dark:bg-indigo-950/60 dark:text-indigo-200",
    topRibbonClass: "from-indigo-500 via-primary to-amber-500",
    orbPrimaryClass: "bg-indigo-500/15 dark:bg-indigo-500/20",
    orbSecondaryClass: "bg-amber-500/12 dark:bg-amber-500/15",
    cardGlowClass: "ring-1 ring-indigo-500/20 dark:ring-indigo-400/25",
    bannerGradientClass:
      "from-indigo-500/12 via-primary/10 to-amber-500/10 dark:from-indigo-500/20 dark:via-primary/15 dark:to-amber-500/15",
  },
  "diwali-dasara": {
    id: "diwali-dasara",
    shortLabel: "Diwali & Dasara",
    seasonTitle: "Dasara & Deepavali Lights",
    greeting: "Shubh Deepavali & Nada Habba Dasara",
    subtitle: "Warm golden lights, festive joy, and cultural celebrations across Karnataka.",
    motif: "🪔",
    particleShape: "lantern",
    particleDirection: "rise",
    particleColors: ["#f59e0b", "#fb7185", "#fbbf24"],
    pillClass:
      "border-amber-300/70 bg-amber-50/90 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200",
    topRibbonClass: "from-amber-500 via-orange-500 to-rose-500",
    orbPrimaryClass: "bg-amber-500/20 dark:bg-amber-500/20",
    orbSecondaryClass: "bg-rose-500/15 dark:bg-rose-500/20",
    cardGlowClass: "ring-1 ring-amber-500/25 dark:ring-amber-400/30",
    bannerGradientClass:
      "from-amber-500/15 via-orange-500/12 to-rose-500/10 dark:from-amber-500/20 dark:via-orange-500/15 dark:to-rose-500/15",
  },
  "tech-fest": {
    id: "tech-fest",
    shortLabel: "Campus Fest",
    seasonTitle: "Campus Tech & Cultural Fest",
    greeting: "Campus Innovation & Fest Week",
    subtitle: "Hackathons, workshops, cultural showcases, and inter-department competitions.",
    motif: "✨",
    particleShape: "spark",
    particleDirection: "rise",
    particleColors: ["#06b6d4", "#3b82f6", "#8b5cf6"],
    pillClass:
      "border-cyan-300/70 bg-cyan-50/85 text-cyan-900 dark:border-cyan-700/70 dark:bg-cyan-950/60 dark:text-cyan-200",
    topRibbonClass: "from-cyan-500 via-primary to-violet-500",
    orbPrimaryClass: "bg-cyan-500/15 dark:bg-cyan-500/20",
    orbSecondaryClass: "bg-violet-500/15 dark:bg-violet-500/20",
    cardGlowClass: "ring-1 ring-cyan-500/20 dark:ring-cyan-400/25",
    bannerGradientClass:
      "from-cyan-500/12 via-primary/10 to-violet-500/12 dark:from-cyan-500/20 dark:via-primary/15 dark:to-violet-500/20",
  },
  academic: {
    id: "academic",
    shortLabel: "Academic",
    seasonTitle: "Unified Academic Campus",
    greeting: "Focused Semester · Knowledge & Innovation",
    subtitle: "Your daily hub for classes, attendance, projects, and examinations.",
    motif: "🏛️",
    particleShape: "star",
    particleDirection: "rise",
    particleColors: ["#3b82f6", "#0ea5e9", "#6366f1"],
    pillClass:
      "border-primary/30 bg-primary/10 text-primary dark:border-primary/40 dark:bg-primary/20 dark:text-primary-foreground",
    topRibbonClass: "from-sky-500 via-primary to-indigo-500",
    orbPrimaryClass: "bg-sky-500/15 dark:bg-sky-500/15",
    orbSecondaryClass: "bg-primary/12 dark:bg-primary/15",
    cardGlowClass: "ring-1 ring-primary/15 dark:ring-primary/25",
    bannerGradientClass:
      "from-sky-500/10 via-primary/10 to-indigo-500/10 dark:from-sky-500/15 dark:via-primary/15 dark:to-indigo-500/15",
  },
};

export function detectFestivalTheme(date: Date = new Date()): FestivalTheme {
  const month = date.getMonth() + 1; // 1-12
  const day = date.getDate();

  if (month === 12 && day >= 1 && day <= 26) {
    return FESTIVAL_THEMES["winter-fest"];
  }
  if ((month === 12 && day >= 27) || (month === 1 && day <= 18)) {
    return FESTIVAL_THEMES.sankranti;
  }
  if (month === 1 && day >= 19 && day <= 28) {
    return FESTIVAL_THEMES.republic;
  }
  if ((month === 2 && day >= 20) || month === 3 || (month === 4 && day <= 15)) {
    return FESTIVAL_THEMES["spring-ugadi"];
  }
  if (month === 8 && day >= 8 && day <= 18) {
    return FESTIVAL_THEMES.independence;
  }
  if (month === 9 && day >= 1 && day <= 18) {
    return FESTIVAL_THEMES["teachers-day"];
  }
  if (month === 10 || (month === 11 && day <= 20)) {
    return FESTIVAL_THEMES["diwali-dasara"];
  }
  return FESTIVAL_THEMES.academic;
}

export function resolveCampusTheme(
  date: Date = new Date(),
  events: CollegeEvent[] = [],
  overrideId: FestivalThemeId | null = null
): {
  theme: FestivalTheme;
  upcomingEvent: CollegeEvent | null;
  daysUntilEvent: number | null;
} {
  const upcomingCandidates = events
    .filter((evt) => evt.status === "published")
    .map((evt) => {
      try {
        const diff = differenceInCalendarDays(parseISO(evt.startDateTime), date);
        return { evt, diff };
      } catch {
        return null;
      }
    })
    .filter((item): item is { evt: CollegeEvent; diff: number } => item !== null && item.diff >= 0)
    .sort((a, b) => a.diff - b.diff);

  const nearest = upcomingCandidates[0] ?? null;

  if (overrideId) {
    return {
      theme: FESTIVAL_THEMES[overrideId],
      upcomingEvent: nearest?.evt ?? null,
      daysUntilEvent: nearest?.diff ?? null,
    };
  }

  const calendarTheme = detectFestivalTheme(date);
  if (
    calendarTheme.id === "academic" &&
    nearest &&
    nearest.diff <= 10 &&
    (nearest.evt.category === "technical" ||
      nearest.evt.category === "cultural" ||
      nearest.evt.category === "sports")
  ) {
    return {
      theme: FESTIVAL_THEMES["tech-fest"],
      upcomingEvent: nearest.evt,
      daysUntilEvent: nearest.diff,
    };
  }

  return {
    theme: calendarTheme,
    upcomingEvent: nearest?.evt ?? null,
    daysUntilEvent: nearest?.diff ?? null,
  };
}
