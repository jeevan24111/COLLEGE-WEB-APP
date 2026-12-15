-- =============================================================================
-- 005_teacher_internal_marks.sql
-- Grants assigned teachers permission to insert/update internal assessment marks
-- in public.results directly (in addition to admin control)
-- =============================================================================

ALTER TABLE public.results
  ADD COLUMN IF NOT EXISTS assessment_format TEXT DEFAULT 'cie_total';

DROP POLICY IF EXISTS "results_teacher_write" ON public.results;
CREATE POLICY "results_teacher_write" ON public.results
  FOR ALL TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_teacher()
      AND EXISTS (
        SELECT 1 FROM public.students st
        WHERE st.uid = results.student_uid
          AND public.teacher_assigned_class(st.section_id, results.subject_id)
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_teacher()
      AND EXISTS (
        SELECT 1 FROM public.students st
        WHERE st.uid = results.student_uid
          AND public.teacher_assigned_class(st.section_id, results.subject_id)
      )
    )
  );
