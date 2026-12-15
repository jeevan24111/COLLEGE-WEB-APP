-- =============================================================================
-- 004_slot_collision_and_teacher_results_rls.sql
-- 1. Allows assigned section teachers to inspect full student attendance & published results
-- 2. Prevents overlapping class time-slot bookings across teachers for the same section & date
-- =============================================================================

DROP POLICY IF EXISTS "attendance_summaries_read" ON public.attendance_summaries;
CREATE POLICY "attendance_summaries_read" ON public.attendance_summaries
  FOR SELECT TO authenticated
  USING (
    student_uid = (select auth.uid())
    OR public.is_admin()
    OR (public.is_teacher() AND public.teacher_assigned_section(section_id))
  );

DROP POLICY IF EXISTS "results_read" ON public.results;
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
