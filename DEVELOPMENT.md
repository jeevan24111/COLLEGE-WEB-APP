# Development Log & Deliverable Checklist

## Institution Context
- Default Institution: **Government Engineering College, Mosalehosahalli, Hassan, Karnataka** (configurable at `/admin/settings`).

## Implemented & Verified Deliverables

### Completed Modules
- [x] **Web Project Setup**: Next.js 15 App Router, React 19, strict TypeScript, Tailwind CSS, Radix UI, Lucide, React Hook Form, Zod, TanStack Query, TanStack Table, Zustand, Recharts, date-fns, Sonner, next-themes.
- [x] **Design System & AppShell**: Light/Dark theme tokens (`src/app/globals.css`), collapsible sidebar, mobile drawer, topbar, breadcrumbs, RoleBadge, StatCard, AttendanceProgress, DataTable, ConfirmDialog, FileUploader, Empty/Error/Skeleton states.
- [x] **Authentication & Authorization**: `/login`, `/forgot-password`, `/unauthorized`, `/account-disabled`, `RoleGuard`, centralized permission matrix (`src/constants/permissions.ts`), Firestore Security Rules (`firestore.rules`), Storage Security Rules (`storage.rules`).
- [x] **Student Portal**: Dashboard, Attendance summary + shortage recovery calculator, Subject-wise date history, Daily/Weekly Timetable, Examinations, Published Results, Notices & Events, Assignments & Submissions, Fee ledger & Receipts, Notifications, Profile & Settings.
- [x] **Teacher Portal**: Dashboard, Assigned Subjects, Class Rosters, Idempotent Attendance Marking (`Mark All Present`), Attendance History & Audited Corrections, CSV/Print Reports, Assignment Creation & Grading, Class Announcements, Teaching Timetable, Profile & Settings.
- [x] **Administrator Portal**: Dashboard, User Provisioning & Activation/Deactivation, Student & Teacher Directories, Student Onboarding, Departments, Courses & Academic Years, Semesters & Sections, Subjects & Teacher Assignments, Conflict-Checked Timetable Builder, Attendance Monitor, Examinations, Results Publishing, Notices, Assignments Overview, Fee Records & Offline Payments, Events, CSV/Print Reports, Immutable Audit Logs, College Settings.
- [x] **Firebase Cloud Functions (`functions/src/`)**: `provisionUserAccount`, `updateUserStatusOrRole`, `submitAttendanceSession`, `correctAttendanceRecord`, `recordOfflineFeePayment`, plus Firestore notification triggers (`onNoticeCreated`, `onAssignmentCreated`, `onExaminationPublished`, `onResultPublished`, `onEventCreated`).
- [x] **Web Push & In-App Notifications**: `notifications` history + `deviceTokens` + `/firebase-messaging-sw.js` + `src/lib/firebase/messaging.ts`.
- [x] **Documentation**: `README.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `FIREBASE_SETUP.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`.

### External Configuration / Blocked Until Credentials Supplied
- Live Firebase project connection (`NEXT_PUBLIC_FIREBASE_*` keys and `NEXT_PUBLIC_FIREBASE_VAPID_KEY` in `.env.local`) and live Firebase deployment (`firebase login` / project billing for Cloud Functions v2).
- Local preview mode (`NEXT_PUBLIC_ENABLE_DEMO_MODE=true`) is cleanly separated from production Firebase services and clearly labeled in the UI when Firebase credentials are absent.
- Firestore Security Rules unit test suite (`tests/security/firestore.rules.test.ts`) and Playwright E2E suite (`tests/e2e/portals.spec.ts`) are authored; Firestore rules tests require `firebase emulators:exec` with `firebase-tools` installed and authenticated/available in the environment.

### Automated Verification Results
- `npm run typecheck` (`tsc --noEmit`): Passed (exit code 0).
- `npm run lint` (`next lint`): Passed with no warnings or errors.
- `npm run functions:build` (`tsc` in `functions/`): Passed (exit code 0).
- `npm test` (`vitest run`): 4 test files, 15 tests passed (`attendance.test.ts`, `timetable.test.ts`, `permissions.test.ts`, `studentAttendanceProgress.test.tsx`).
- `npm run build` (`next build`): Passed across 54 routes (exit code 0).
- `npm run test:e2e` (`playwright test`): Blocked — Playwright headless Chromium binary not installed in cache (`npx playwright install` required).
- Live Chrome DevTools verification: Blocked — Chrome remote debugging not enabled (`DevToolsActivePort` not found at `/home/zetaorion/.config/google-chrome/DevToolsActivePort`).

