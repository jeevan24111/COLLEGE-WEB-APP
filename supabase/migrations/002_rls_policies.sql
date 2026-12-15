-- =============================================================================
-- 002_rls_policies.sql — PostgreSQL Row Level Security Policies
-- Enforces strict multi-role isolation (student, teacher, admin) at database level
-- Uses (select auth.uid()) and explicit TO authenticated / TO anon, authenticated clauses
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.uid = (select auth.uid()) AND u.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.role FROM public.users u
  WHERE u.uid = (select auth.uid()) AND u.is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'teacher';
$$;

CREATE OR REPLACE FUNCTION public.teacher_assigned_section(sec_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.teacher_assignments ta
    WHERE ta.teacher_uid = (select auth.uid())
      AND ta.section_id = sec_id
      AND ta.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.teacher_assigned_class(sec_id TEXT, sub_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.teacher_assignments ta
    WHERE ta.teacher_uid = (select auth.uid())
      AND ta.section_id = sec_id
      AND ta.subject_id = sub_id
      AND ta.status = 'active'
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.college_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Institutional Settings & Academic Master Data
CREATE POLICY "settings_read" ON public.college_settings
  FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "settings_admin_write" ON public.college_settings
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "departments_read" ON public.departments
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "departments_admin_write" ON public.departments
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "courses_read" ON public.courses
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "courses_admin_write" ON public.courses
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "academic_years_read" ON public.academic_years
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "academic_years_admin_write" ON public.academic_years
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "semesters_read" ON public.semesters
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "semesters_admin_write" ON public.semesters
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "sections_read" ON public.sections
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "sections_admin_write" ON public.sections
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "subjects_read" ON public.subjects
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "subjects_admin_write" ON public.subjects
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Users (self can read & update safe profile fields without escalating role/is_active)
CREATE POLICY "users_read_self_or_admin" ON public.users
  FOR SELECT TO authenticated USING ((select auth.uid()) = uid OR public.is_admin());
CREATE POLICY "users_update_self" ON public.users
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = uid AND public.is_active_user())
  WITH CHECK (
    (select auth.uid()) = uid
    AND role = public.current_user_role()
    AND is_active = public.is_active_user()
  );
CREATE POLICY "users_admin_all" ON public.users
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Students & Teachers
CREATE POLICY "students_read" ON public.students
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = uid
    OR public.is_admin()
    OR (public.is_teacher() AND public.teacher_assigned_section(section_id))
  );
CREATE POLICY "students_admin_write" ON public.students
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "teachers_read" ON public.teachers
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "teachers_admin_write" ON public.teachers
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "teacher_assignments_read" ON public.teacher_assignments
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "teacher_assignments_admin_write" ON public.teacher_assignments
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Timetables
CREATE POLICY "timetables_read" ON public.timetables
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "timetables_admin_write" ON public.timetables
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Class Sessions, Attendance & Summaries (mutations performed through SECURITY DEFINER RPCs)
CREATE POLICY "class_sessions_read" ON public.class_sessions
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (public.is_teacher() AND teacher_uid = (select auth.uid()))
    OR public.teacher_assigned_section(section_id)
  );

CREATE POLICY "attendance_read" ON public.attendance
  FOR SELECT TO authenticated
  USING (
    student_uid = (select auth.uid())
    OR public.is_admin()
    OR (public.is_teacher() AND public.teacher_assigned_class(section_id, subject_id))
  );

CREATE POLICY "attendance_summaries_read" ON public.attendance_summaries
  FOR SELECT TO authenticated
  USING (
    student_uid = (select auth.uid())
    OR public.is_admin()
    OR (public.is_teacher() AND public.teacher_assigned_section(section_id))
  );

-- Examinations & Results
CREATE POLICY "examinations_read" ON public.examinations
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "examinations_admin_write" ON public.examinations
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "results_read" ON public.results
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (student_uid = (select auth.uid()) AND is_published = TRUE)
    OR (
      public.is_teacher()
      AND is_published = TRUE
      AND EXISTS (
        SELECT 1 FROM public.students st
        WHERE st.uid = results.student_uid
          AND public.teacher_assigned_section(st.section_id)
      )
    )
  );
CREATE POLICY "results_admin_write" ON public.results
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Notices & Events
CREATE POLICY "notices_read" ON public.notices
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "notices_teacher_or_admin_insert" ON public.notices
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin() OR (public.is_teacher() AND posted_by = (select auth.uid()))
  );
CREATE POLICY "notices_owner_or_admin_update" ON public.notices
  FOR UPDATE TO authenticated
  USING (public.is_admin() OR (public.is_teacher() AND posted_by = (select auth.uid())))
  WITH CHECK (public.is_admin() OR (public.is_teacher() AND posted_by = (select auth.uid())));

CREATE POLICY "events_public_college_read" ON public.events
  FOR SELECT TO anon USING (status = 'published' AND target_type = 'college');
CREATE POLICY "events_read" ON public.events
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "events_admin_write" ON public.events
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Assignments & Submissions
CREATE POLICY "assignments_read" ON public.assignments
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "assignments_teacher_insert" ON public.assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_teacher()
      AND teacher_uid = (select auth.uid())
      AND public.teacher_assigned_class(section_id, subject_id)
    )
  );
CREATE POLICY "assignments_teacher_update" ON public.assignments
  FOR UPDATE TO authenticated
  USING (public.is_admin() OR teacher_uid = (select auth.uid()))
  WITH CHECK (public.is_admin() OR teacher_uid = (select auth.uid()));

CREATE POLICY "submissions_read" ON public.assignment_submissions
  FOR SELECT TO authenticated
  USING (
    student_uid = (select auth.uid())
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.assignment_id = assignment_submissions.assignment_id
        AND a.teacher_uid = (select auth.uid())
    )
  );
CREATE POLICY "submissions_student_upsert" ON public.assignment_submissions
  FOR INSERT TO authenticated
  WITH CHECK (student_uid = (select auth.uid()) AND public.is_active_user());
CREATE POLICY "submissions_student_or_teacher_update" ON public.assignment_submissions
  FOR UPDATE TO authenticated
  USING (
    student_uid = (select auth.uid())
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.assignment_id = assignment_submissions.assignment_id
        AND a.teacher_uid = (select auth.uid())
    )
  )
  WITH CHECK (
    student_uid = (select auth.uid())
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.assignment_id = assignment_submissions.assignment_id
        AND a.teacher_uid = (select auth.uid())
    )
  );

-- Fees & Transactions (students read own; admins write)
CREATE POLICY "fees_read" ON public.fees
  FOR SELECT TO authenticated USING (student_uid = (select auth.uid()) OR public.is_admin());
CREATE POLICY "fees_admin_write" ON public.fees
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "fee_transactions_read" ON public.fee_transactions
  FOR SELECT TO authenticated USING (student_uid = (select auth.uid()) OR public.is_admin());

-- Notifications & Audit Logs
CREATE POLICY "notifications_read_own" ON public.notifications
  FOR SELECT TO authenticated USING (recipient_uid = (select auth.uid()));
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_uid = (select auth.uid()))
  WITH CHECK (recipient_uid = (select auth.uid()));

CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT TO authenticated USING (public.is_admin());

-- Storage Bucket Policies for `college-attachments` (INSERT + SELECT + UPDATE required for upsert)
CREATE POLICY "attachments_authenticated_read" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'college-attachments' AND public.is_active_user());
CREATE POLICY "attachments_authenticated_insert" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'college-attachments' AND public.is_active_user());
CREATE POLICY "attachments_authenticated_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'college-attachments' AND (owner = (select auth.uid()) OR public.is_admin()))
  WITH CHECK (bucket_id = 'college-attachments' AND (owner = (select auth.uid()) OR public.is_admin()));
CREATE POLICY "attachments_owner_or_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'college-attachments' AND (owner = (select auth.uid()) OR public.is_admin()));
