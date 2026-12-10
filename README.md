# College Web App

**A Unified Web Platform for Students, Teachers, and Administrators**

Built for **Government Engineering College, Mosalehosahalli, Hassan, Karnataka** (configurable through Admin -> College Settings).

## Overview

College Web App replaces scattered paper registers, physical notice boards, and ad-hoc messaging groups with a single, role-based, responsive SPA using **Vite**, **React**, **React Router**, **TypeScript**, **Tailwind CSS**, **Radix UI**, and **Supabase PostgreSQL**.

### Portals
- **Student Portal (`/student/*`)**: Attendance summaries & shortage recovery calculator, daily/weekly timetable, exam schedule, published results, notices & events, assignments & submissions, fee ledger & receipts, in-app notifications, profile & settings.
- **Teacher Portal (`/teacher/*`)**: Assigned subjects & class rosters, idempotent session attendance marking, audited attendance corrections, attendance CSV/print reports, assignment creation & grading, class announcements, personal timetable.
- **Administrator Portal (`/admin/*`)**: Edge-Function user provisioning, student/teacher directories, departments/courses/years/semesters/sections/subjects, teacher-subject assignments, conflict-checked timetable builder, attendance compliance monitor, exam & result publishing, notices, offline fee payment recording, events, reports, immutable audit logs, and college settings.

## Tech Stack & Dependency Purpose

| Package | Purpose |
| --- | --- |
| `vite`, `react`, `react-dom`, `react-router-dom` | Lightweight bundler, SPA runtime, and client-side code-split routing |
| `typescript` | Strict compile-time type checking |
| `tailwindcss`, `tailwindcss-animate` | Utility-first responsive styling & design tokens |
| `@radix-ui/*`, `lucide-react` | Accessible UI primitives & consistent iconography |
| `react-hook-form`, `@hookform/resolvers`, `zod` | Validated forms and shared schemas |
| `@tanstack/react-query`, `@tanstack/react-table` | Server-state caching/invalidation and sortable/filterable/paginated tables |
| `zustand` | Minimal client-only UI state (sidebar collapse & mobile drawer) |
| `recharts` | Attendance and institutional analytics charts |
| `date-fns`, `sonner` | Date formatting, toast feedback |
| `@supabase/supabase-js` | Supabase Auth, PostgreSQL PostgREST queries, RPC calls, and Storage |
| `vitest`, `@testing-library/react`, `@playwright/test` | Unit, component, SQL RLS schema, and E2E testing |

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and supply your Supabase Project URL and Anon Key (or keep `VITE_ENABLE_DEMO_MODE=true` for offline local evaluation):
   ```bash
   cp .env.example .env.local
   ```
3. Apply Supabase PostgreSQL migrations (`supabase/migrations/001_schema.sql`, `002_rls_policies.sql`, `003_functions_and_triggers.sql`) and seed data (`supabase/seed.sql`) when connecting a live Supabase project.
4. Run the Vite development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000).

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Feature-based modular architecture, Vite + React Router structure, and layer boundaries
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Supabase PostgreSQL relational schema, foreign keys, indexes, and triggers
- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — Supabase project, Auth, PostgreSQL migrations, RLS, Storage, and Edge Functions setup
- [SECURITY.md](./SECURITY.md) — Authentication, PostgreSQL Row Level Security, RPC boundaries, and secret hygiene
- [TESTING.md](./TESTING.md) — Running Vitest, RLS schema tests, and Playwright E2E tests
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Deploying Supabase migrations/Edge Functions and static Vite builds
- [DEVELOPMENT.md](./DEVELOPMENT.md) — Migration status and verified command outputs
