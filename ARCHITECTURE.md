# Architecture Documentation

## Feature-Based Modular Architecture (Vite + React Router + Supabase PostgreSQL)

```
src/
  App.tsx              Code-split React Router routes & RoleGuard portal boundaries
  main.tsx             Lightweight Vite entry point
  features/            Feature modules & UI/domain orchestration (auth, dashboard, attendance, timetable, examinations, results, notices, events, assignments, fees, students, teachers, academics, users, reports, notifications, common)
  components/          Reusable UI primitives (ui/, layout/, common/, attendance/, notifications/, forms/, tables/, providers/)
  hooks/               Shared React hooks (useCollegeData.ts, usePermissions.ts)
  stores/              Client-only UI state via Zustand (uiStore.ts)
  services/            Supabase PostgreSQL, Auth, Storage, RPC & Edge Function operations (with Local Preview adapter)
  lib/                 Supabase client init, RBAC policy, Zod schemas, demo adapter, math/CSV/timetable utilities
  types/               Strict TypeScript domain models
supabase/
  migrations/          PostgreSQL schema (001), Row Level Security policies (002), PL/pgSQL RPCs & notification triggers (003)
  functions/           Deno Edge Functions (provision-user, update-user-status)
  seed.sql             Initial institutional academic master rows
```

## Major Architectural Decisions
1. **Lightweight Vite + React Router SPA (`src/App.tsx`, `src/main.tsx`)**: Replaced Next.js SSR/App Router and Firebase SDK with Vite 6, `react-router-dom` lazy routes, and a lightweight `ThemeProvider`, reducing dependencies by >200 packages and speeding up local startup and builds.
2. **Feature-Scoped Services (`src/services/*`)**: Every database query, Storage upload, RPC call (`submit_attendance_session`, `correct_attendance_record`, `record_offline_fee_payment`), and Edge Function invocation (`provision-user`, `update-user-status`) lives cleanly behind domain service modules with `snake_case` <-> `camelCase` Postgres row mappers (`src/services/shared/helpers.ts`).
3. **Server State vs UI State Separation**: TanStack Query caches asynchronous PostgreSQL reads (`useAcademicReferences`, `useStudentProfile`, `useTeacherScope`), while Zustand (`useUiStore`) holds lightweight client UI state (sidebar collapse & mobile drawer).
4. **PostgreSQL Row Level Security & `SECURITY DEFINER` RPCs**: Route guards (`RoleGuard`) and centralized RBAC (`src/lib/permissions/rbac.ts`) mirror `002_rls_policies.sql` and `003_functions_and_triggers.sql` so multi-role isolation, atomic attendance recalculation, and fee ledger integrity are enforced in PostgreSQL.

## Service & Backend Operations

| Operation | Execution | Auth & Role | Notes |
| --- | --- | --- | --- |
| `provision-user` | Supabase Edge Function | Active `admin` | Uses `auth.admin.createUser`, inserts `users` + `students`/`teachers` + `audit_logs` |
| `update-user-status` | Supabase Edge Function | Active `admin` | Updates Auth ban/claims, syncs `users` + `students`/`teachers`, logs `audit_logs` |
| `submit_attendance_session` | Postgres RPC (`SECURITY DEFINER`) | Active `teacher` (assigned) or `admin` | Atomic transaction: `class_sessions` + `attendance` + `attendance_summaries` + shortage `notifications` + `audit_logs` |
| `correct_attendance_record` | Postgres RPC (`SECURITY DEFINER`) | Active `teacher` (assigned) or `admin` | Mandatory reason; updates `attendance` + `attendance_summaries` + before/after `audit_logs` |
| `record_offline_fee_payment` | Postgres RPC (`SECURITY DEFINER`) | Active `admin` | Locks `fees` row, validates balance, inserts `fee_transactions`, student notification, `audit_logs` |
| `createTimetableSlot` | Client + Postgres RLS | `admin` | Runs `detectTimetableConflicts` before writing `timetables` |
| Notices / Assignments / Exams / Results / Events | Client + Postgres Triggers | Scoped `teacher` / `admin` | Automatic `AFTER INSERT/UPDATE` SQL triggers populate `notifications` |
