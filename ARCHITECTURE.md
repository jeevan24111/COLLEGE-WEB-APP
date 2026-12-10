# Architecture Documentation

## Layered Web Architecture

```
Presentation Layer (src/app/, src/components/, src/features/)
   │  Next.js App Router layouts, RoleGuard, AppShell, DataTable, Forms, Recharts
   ▼
Application / Service Layer (src/services/, src/schemas/, src/constants/, src/lib/utils/)
   │  Zod validation, attendance & timetable conflict engines, typed service modules
   ▼
Backend / Data Layer (Firebase Web SDK + Cloud Functions + Firestore/Storage Rules)
   │  Firebase Auth, Cloud Firestore, Cloud Functions v2 (Admin SDK), Storage, FCM
```

## Request Flow
1. User signs in at `/login` via Firebase Authentication (`signInWithEmailAndPassword`).
2. `AuthProvider` subscribes to `onAuthStateChanged` and loads the `users/{uid}` profile + trusted role.
3. `RoleGuard` verifies active status (`isActive === true`) and route prefix access (`/student`, `/teacher`, `/admin`).
4. Client services validate inputs with Zod (`src/schemas/index.ts`), query indexed Firestore collections, and invoke trusted Cloud Functions (`provisionUserAccount`, `updateUserStatusOrRole`, `submitAttendanceSession`, `correctAttendanceRecord`, `recordOfflineFeePayment`).
5. Firestore triggers (`onNoticeCreated`, `onAssignmentCreated`, `onExaminationPublished`, `onResultPublished`, `onEventCreated`) persist durable `notifications` documents and send non-sensitive Web Push messages via FCM.

## Service Modules (`src/services/*` & `functions/src/*`)

Client services are organized into focused domain folders (`src/services/auth/`, `users/`, `academics/`, `timetable/`, `attendance/`, `examinations/`, `notices/`, `assignments/`, `fees/`, `notifications/`, `reports/`, `shared/`), re-exported through `src/services/collegeService.ts`:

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

