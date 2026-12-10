import type { CollegeSettings } from "@/types/domain";

export const DEFAULT_COLLEGE_SETTINGS: CollegeSettings = {
  settingId: "main",
  collegeName: "Government Engineering College, Mosalehosahalli",
  shortName: "GEC Mosalehosahalli",
  address: "Mosalehosahalli, Hassan District",
  city: "Hassan",
  state: "Karnataka",
  pincode: "573212",
  phone: "+91 8172 240100",
  email: "principal@gecmh.ac.in",
  website: "https://gecmh.karnataka.gov.in",
  logoUrl: "/icons/icon-192.svg",
  currentAcademicYearId: "ay-2026-27",
  currentSemesterId: "sem-5",
  attendanceThreshold: 75,
  timezone: "Asia/Kolkata",
  dateFormat: "dd MMM yyyy",
  notificationsEnabled: true,
  updatedAt: "2026-08-01T09:00:00.000Z",
};

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  isDemoModeEnabled: boolean;
  url: string;
  anonKey: string;
  missingKeys: string[];
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const url = env.VITE_SUPABASE_URL ?? "";
  const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";

  const required = {
    VITE_SUPABASE_URL: url,
    VITE_SUPABASE_ANON_KEY: anonKey,
  };

  const missingKeys = Object.entries(required)
    .filter(([, val]) => !val || val.startsWith("your-") || val.includes("your-project-ref"))
    .map(([key]) => key);

  const isDemoModeEnabled =
    env.VITE_ENABLE_DEMO_MODE === "true" || missingKeys.length > 0;

  return {
    isConfigured: missingKeys.length === 0,
    isDemoModeEnabled,
    url,
    anonKey,
    missingKeys,
  };
}
