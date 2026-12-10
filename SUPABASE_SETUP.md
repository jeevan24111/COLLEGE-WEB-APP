# Supabase Setup Guide

## 1. Create a Supabase Project & Configure Environment
1. Create a new project at [supabase.com](https://supabase.com).
2. Copy **Project URL** (`VITE_SUPABASE_URL`) and **Anon Public Key** (`VITE_SUPABASE_ANON_KEY`) into `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Set `VITE_ENABLE_DEMO_MODE=false` when connecting to your live Supabase instance.

## 2. Apply PostgreSQL Migrations & Seed Data
Run the SQL files in order via Supabase SQL Editor or the Supabase CLI (`supabase db push`):
1. `supabase/migrations/001_schema.sql` — Tables, foreign keys, constraints, indexes, and private `college-attachments` Storage bucket.
2. `supabase/migrations/002_rls_policies.sql` — Row Level Security policies across all 25 tables and Storage objects.
3. `supabase/migrations/003_functions_and_triggers.sql` — Transactional RPCs (`submit_attendance_session`, `correct_attendance_record`, `record_offline_fee_payment`) and notification dispatch triggers.
4. `supabase/seed.sql` — Starter institutional settings, departments, courses, academic years, semesters, sections, and subjects.

## 3. Deploy Supabase Edge Functions
Admin user provisioning (`provision-user`) and account activation/role management (`update-user-status`) use Supabase Service Role privileges inside Edge Functions:
```bash
supabase functions deploy provision-user
supabase functions deploy update-user-status
```

## 4. Bootstrap First Administrator Account
1. In Supabase Dashboard -> **Authentication -> Users**, create the initial admin user.
2. Insert the corresponding profile row into `public.users` with `role = 'admin'` and `is_active = TRUE`.
3. From the live UI (`/admin/users`), all subsequent student, faculty, and admin accounts can be provisioned safely through `provision-user`.
