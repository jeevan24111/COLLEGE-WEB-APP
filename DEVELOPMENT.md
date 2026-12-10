# Development Status & Migration Notes

## Stack Migration Completed
- Migrated frontend from Next.js App Router (`next`, `next-themes`) to **Vite 6 + React 19 + React Router v7** with lazy-loaded portal route chunks and custom `ThemeProvider`.
- Migrated database, authentication, storage, transactional RPCs, and triggers from Firebase (`firebase`, `firebase-admin`, `firebase-functions`) to **Supabase PostgreSQL**:
  - `supabase/migrations/001_schema.sql`: 25 normalized PostgreSQL tables, foreign keys, constraints, indexes, and `college-attachments` bucket.
  - `supabase/migrations/002_rls_policies.sql`: Row Level Security policies across all tables and storage objects.
  - `supabase/migrations/003_functions_and_triggers.sql`: PL/pgSQL `SECURITY DEFINER` RPCs (`submit_attendance_session`, `correct_attendance_record`, `record_offline_fee_payment`) and notification dispatch triggers.
  - `supabase/functions/`: Deno Edge Functions (`provision-user`, `update-user-status`).
- Preserved Local Preview Mode (`src/lib/demo/`) automatically when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not configured in `.env.local`.

## Environment Prerequisites for Full Live Integration
- Run Supabase migrations (`001`–`003`) and `supabase/seed.sql` on a hosted or local Supabase instance (`supabase start`) to enable live PostgreSQL persistence.
- Install Playwright browser binaries (`npx playwright install`) if running `npm run test:e2e`.
