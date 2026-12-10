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

export interface FirebaseConfigStatus {
  isConfigured: boolean;
  useEmulators: boolean;
  isDemoModeEnabled: boolean;
  missingKeys: string[];
}

export function getFirebaseConfigStatus(): FirebaseConfigStatus {
  const required = {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  const missingKeys = Object.entries(required)
    .filter(([, val]) => !val || val.startsWith("your-"))
    .map(([key]) => key);

  const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";
  const isDemoModeEnabled =
    process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "true" ||
    (missingKeys.length > 0 && !useEmulators);

  return {
    isConfigured: missingKeys.length === 0,
    useEmulators,
    isDemoModeEnabled,
    missingKeys,
  };
}

