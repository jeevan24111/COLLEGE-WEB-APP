# Architecture Documentation

## Feature-Based Modular Architecture

```
src/
  app/                 Routing & layouts only (thin wrappers importing @/features/*)
  features/            Feature modules & UI/domain orchestration (auth, dashboard, attendance, timetable, examinations, results, notices, events, assignments, fees, students, teachers, academics, users, reports, notifications, common)
  components/          Reusable UI primitives (ui/, layout/, common/, attendance/, notifications/, forms/, tables/)
  hooks/               Shared React hooks (useCollegeData.ts, usePermissions.ts)
  stores/              Client-only UI state via Zustand (uiStore.ts)
  services/            Feature-scoped database & Cloud Function operations (auth/, users/, academics/, timetable/, attendance/, examinations/, notices/, assignments/, fees/, notifications/, reports/, shared/)
  lib/                 Firebase Web SDK init, RBAC policy, Zod schemas, demo adapter, math/CSV/timetable utilities
  types/               Strict TypeScript domain models
```

## Major Architectural Decisions
1. **Thin App Router Layer (`src/app/`)**: Every `page.tsx` is a minimal route entry point delegating to a dedicated container in `src/features/`, keeping Next.js routing cleanly separated from feature business logic.
2. **Feature-Scoped Services (`src/services/*`)**: Database operations and Cloud Function calls live in domain-specific service files, backed by a strict Firebase Security Rules + Cloud Functions v2 boundary and an isolated Local Preview adapter when `.env.local` credentials are absent.
3. **Server State vs UI State Separation**: TanStack Query manages asynchronous Firestore/Functions server state (`useAcademicReferences`, `useStudentProfile`, `useTeacherScope`), while Zustand (`useUiStore`) holds only lightweight client UI state (sidebar collapse & mobile drawer).
4. **Defense-in-Depth Authorization**: Route guards (`RoleGuard`) and centralized RBAC (`src/lib/permissions/rbac.ts`) mirror `firestore.rules`, `storage.rules`, and Cloud Functions (`requireActiveCaller`) so client tampering cannot bypass security.

## Service Modules (`src/services/*` & `functions/src/*`)

| Module | Execution | Auth & Role | Notes |
| --- | --- | --- | --- |
| `provisionUserAccount` | Cloud Function | Active `admin` | Creates Auth user, sets custom claims, writes `users` + `students`/`teachers` + `auditLogs` |
| `updateUserStatusOrRole` | Cloud Function | Active `admin` | Activates/deactivates Auth account & updates role claims + `auditLogs` |
| `submitAttendanceSession` | Cloud Function | Active `teacher` (assigned) or `admin` | Atomic transaction: creates `classSessions`, `attendance`, updates `attendanceSummaries`, triggers shortage notifications |
| `correctAttendanceRecord` | Cloud Function | Active `teacher` (assigned) or `admin` | Requires reason; updates `attendance` + `attendanceSummaries` + writes before/after `auditLogs` |
| `recordOfflineFeePayment` | Cloud Function | Active `admin` | Atomic transaction: updates `fees` balance/status, writes `feeTransactions`, notifies student, writes `auditLogs` |
| `createTimetableSlot` | Client + Rule-enforced | `admin` | Runs `detectTimetableConflicts` for teacher, room, and section overlaps before write |
| `createNotice` / `createEvent` | Client + Rule-enforced | `admin` or scoped `teacher` | Triggers Firestore Cloud Function notification dispatch |
| `submitAssignment` / `reviewSubmission` | Client + Rule-enforced | `student` (owner) / `teacher` (owner) | Uploads attachments to Firebase Storage and updates `assignmentSubmissions` |
