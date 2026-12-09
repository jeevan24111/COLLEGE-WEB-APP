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
