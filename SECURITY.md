# Security Model

## Defense-in-Depth Architecture
1. **Authentication (Supabase Auth)**: Email/password login (`supabase.auth.signInWithPassword`) with admin-only provisioning via `supabase/functions/provision-user`. Public client self-registration is disabled (`enable_signup = false`).
2. **Database Authorization (PostgreSQL Row Level Security)**: Every table in `001_schema.sql` has `ENABLE ROW LEVEL SECURITY` in `002_rls_policies.sql`:
   - Helper functions (`is_active_user()`, `current_user_role()`, `is_admin()`, `is_teacher()`, `teacher_assigned_section()`, `teacher_assigned_class()`) enforce role & teaching-scope rules directly inside PostgreSQL.
   - `users_update_self` explicitly forbids non-admins from escalating `role` or flipping `is_active`.
   - Students can read only their own attendance, submissions, fee ledger, notifications, and published results.
3. **Privileged Atomic Operations (`SECURITY DEFINER` RPCs & Edge Functions)**:
   - Attendance recording (`submit_attendance_session`), audited corrections (`correct_attendance_record`), and offline fee payments (`record_offline_fee_payment`) run atomically inside PostgreSQL transactions and write immutable `audit_logs`.
   - User creation and activation/role mutations run strictly inside Deno Edge Functions (`provision-user`, `update-user-status`) using `SUPABASE_SERVICE_ROLE_KEY`, never exposed to browser code.
4. **Storage Isolation**: Uploaded attachments reside in private bucket `college-attachments` gated by active-user RLS policies on `storage.objects` and signed URLs.
