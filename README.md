# College Web App

**A Unified Web Platform for Students, Teachers, and Administrators**

Built for **Government Engineering College, Mosalehosahalli, Hassan, Karnataka** (configurable through Admin -> College Settings).

## Overview

College Web App replaces scattered paper registers, physical notice boards, and ad-hoc messaging groups with a single, role-based, responsive web application using **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Radix UI**, and **Firebase**.

### Portals
- **Student Portal (`/student/*`)**: Attendance summaries & shortage recovery calculator, daily/weekly timetable, exam schedule, published results, notices & events, assignments & submissions, fee ledger & receipts, in-app/push notifications, profile & settings.
- **Teacher Portal (`/teacher/*`)**: Assigned subjects & class rosters, idempotent session attendance marking, audited attendance corrections, attendance CSV/print reports, assignment creation & grading, class announcements, personal timetable.
- **Administrator Portal (`/admin/*`)**: Trusted user provisioning, student/teacher directories, departments/courses/years/semesters/sections/subjects, teacher-subject assignments, conflict-checked timetable builder, attendance compliance monitor, exam & result publishing, notices, offline fee payment recording, events, reports, immutable audit logs, and college settings.

## Tech Stack & Dependency Purpose

| Package | Purpose |
| --- | --- |
| `next`, `react`, `react-dom` | App Router web framework, routing, layouts, SSR/CSR rendering |
| `typescript` | Strict compile-time type checking |
| `tailwindcss`, `tailwindcss-animate` | Utility-first responsive styling & design tokens |
| `@radix-ui/*`, `lucide-react` | Accessible UI primitives & consistent iconography |
| `react-hook-form`, `@hookform/resolvers`, `zod` | Validated forms and shared client/server schemas |
| `@tanstack/react-query`, `@tanstack/react-table` | Server-state caching/invalidation and sortable/filterable/paginated tables |
| `zustand` | Minimal client-only UI state (sidebar collapse & mobile drawer) |
| `recharts` | Attendance and institutional analytics charts |
| `date-fns`, `sonner`, `next-themes` | Date formatting, toast feedback, light/dark themes |
| `firebase`, `firebase-admin`, `firebase-functions` | Authentication, Firestore, Storage, Cloud Functions, FCM Web Push |
| `vitest`, `@testing-library/react`, `@firebase/rules-unit-testing`, `@playwright/test` | Unit, component, Firestore Security Rules, and E2E testing |

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   npm --prefix functions install
   ```
2. Copy `.env.example` to `.env.local` and supply your Firebase Web configuration (or keep `NEXT_PUBLIC_ENABLE_DEMO_MODE=true` for offline local evaluation):
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Layered architecture, request flow, service contracts, and permission matrix
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Firestore collections, document IDs, indexes, and denormalization notes
- [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) — Firebase project, Auth, Firestore, Storage, FCM, App Check, and Emulator setup
- [SECURITY.md](./SECURITY.md) — Authentication, authorization rules, IDOR prevention, and secret hygiene
- [TESTING.md](./TESTING.md) — Running Vitest, Rules Unit Tests, and Playwright E2E tests
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Deploying Rules, Indexes, Cloud Functions, and Next.js hosting
- [DEVELOPMENT.md](./DEVELOPMENT.md) — Implementation status, checklist, and verification logs

