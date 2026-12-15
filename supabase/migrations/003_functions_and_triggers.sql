-- =============================================================================
-- 003_functions_and_triggers.sql
-- Transactional RPC functions and notification/audit triggers replacing
-- Firebase Cloud Functions v2.
-- =============================================================================

-- Generic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Sync teachers.assigned_subject_ids when teacher_assignments changes
CREATE OR REPLACE FUNCTION public.sync_teacher_subjects()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_teacher_uid UUID;
BEGIN
  v_teacher_uid := COALESCE(NEW.teacher_uid, OLD.teacher_uid);
  UPDATE public.teachers t
  SET assigned_subject_ids = COALESCE(
    (
      SELECT ARRAY_AGG(DISTINCT ta.subject_id)
      FROM public.teacher_assignments ta
      WHERE ta.teacher_uid = v_teacher_uid AND ta.status = 'active'
    ),
    '{}'::TEXT[]
  ),
  updated_at = NOW()
  WHERE t.uid = v_teacher_uid;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_teacher_subjects ON public.teacher_assignments;
CREATE TRIGGER trg_sync_teacher_subjects
AFTER INSERT OR UPDATE OR DELETE ON public.teacher_assignments
FOR EACH ROW EXECUTE FUNCTION public.sync_teacher_subjects();

-- -----------------------------------------------------------------------------
-- RPC: submit_attendance_session
-- Atomic attendance submission replacing Firebase callable `submitAttendanceSession`
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_attendance_session(
  p_subject_id TEXT,
  p_section_id TEXT,
  p_date TEXT,
  p_start_time TEXT,
  p_end_time TEXT,
  p_topic TEXT,
  p_records JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller public.users%ROWTYPE;
  v_threshold NUMERIC(5, 2) := 75;
  v_session_id TEXT;
  v_subject_code TEXT;
  v_subject_name TEXT;
  v_total INTEGER := 0;
  v_present INTEGER := 0;
  v_absent INTEGER := 0;
  v_rec JSONB;
  v_student_id UUID;
  v_student_uid UUID;
  v_usn TEXT;
  v_student_name TEXT;
  v_status TEXT;
  v_prev_attended INTEGER;
  v_prev_total INTEGER;
  v_prev_shortage BOOLEAN;
  v_new_attended INTEGER;
  v_new_total INTEGER;
  v_pct NUMERIC(5, 2);
  v_is_shortage BOOLEAN;
BEGIN
  SELECT * INTO v_caller FROM public.users WHERE uid = auth.uid() AND is_active = TRUE;
  IF NOT FOUND OR v_caller.role NOT IN ('teacher', 'admin') THEN
    RAISE EXCEPTION 'Unauthorized: Active teacher or admin account required.';
  END IF;

  IF v_caller.role = 'teacher' AND NOT public.teacher_assigned_class(p_section_id, p_subject_id) THEN
    RAISE EXCEPTION 'You are not assigned to teach this subject in the selected section.';
  END IF;

  IF p_records IS NULL OR jsonb_array_length(p_records) = 0 THEN
    RAISE EXCEPTION 'Attendance session requires at least one student record.';
  END IF;

  SELECT COALESCE(attendance_threshold, 75) INTO v_threshold
  FROM public.college_settings WHERE setting_id = 'main';

  SELECT subject_code, subject_name INTO v_subject_code, v_subject_name
  FROM public.subjects WHERE subject_id = p_subject_id;

  v_session_id := p_section_id || '_' || p_subject_id || '_' || p_date || '_' || REPLACE(p_start_time, ':', '');

  IF EXISTS (SELECT 1 FROM public.class_sessions WHERE session_id = v_session_id) THEN
    RAISE EXCEPTION 'Attendance has already been recorded for this class session. Use the correction workflow to update individual records.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.class_sessions cs
    WHERE cs.section_id = p_section_id
      AND cs.date = p_date
      AND cs.status = 'completed'
      AND NOT (p_end_time <= cs.start_time OR p_start_time >= cs.end_time)
  ) THEN
    RAISE EXCEPTION 'This class time slot (%–%) is already booked for section % on %. Choose a free slot.', p_start_time, p_end_time, p_section_id, p_date;
  END IF;

  v_total := jsonb_array_length(p_records);
  SELECT
    COUNT(*) FILTER (WHERE r->>'status' = 'present'),
    COUNT(*) FILTER (WHERE r->>'status' = 'absent')
  INTO v_present, v_absent
  FROM jsonb_array_elements(p_records) AS r;

  INSERT INTO public.class_sessions (
    session_id, subject_id, section_id, teacher_id, teacher_uid,
    date, start_time, end_time, topic, total_students, present_count, absent_count, status
  ) VALUES (
    v_session_id, p_subject_id, p_section_id, v_caller.uid, v_caller.uid,
    p_date, p_start_time, p_end_time, COALESCE(p_topic, ''), v_total, v_present, v_absent, 'completed'
  );

  FOR v_rec IN SELECT * FROM jsonb_array_elements(p_records)
  LOOP
    v_student_id := (v_rec->>'studentId')::UUID;
    v_student_uid := (v_rec->>'studentUid')::UUID;
    v_usn := COALESCE(v_rec->>'usn', '');
    v_student_name := COALESCE(v_rec->>'studentName', '');
    v_status := v_rec->>'status';

    IF v_status NOT IN ('present', 'absent') THEN
      RAISE EXCEPTION 'Invalid attendance status: %', v_status;
    END IF;

    INSERT INTO public.attendance (
      attendance_id, session_id, student_id, student_uid, usn, student_name,
      subject_id, section_id, date, status, marked_by
    ) VALUES (
      v_session_id || '_' || v_student_id::TEXT, v_session_id, v_student_id, v_student_uid, v_usn, v_student_name,
      p_subject_id, p_section_id, p_date, v_status, v_caller.uid
    );

    SELECT attended_classes, total_classes, is_shortage
    INTO v_prev_attended, v_prev_total, v_prev_shortage
    FROM public.attendance_summaries
    WHERE summary_id = v_student_id::TEXT || '_' || p_subject_id;

    v_prev_attended := COALESCE(v_prev_attended, 0);
    v_prev_total := COALESCE(v_prev_total, 0);
    v_prev_shortage := COALESCE(v_prev_shortage, FALSE);

    v_new_attended := v_prev_attended + CASE WHEN v_status = 'present' THEN 1 ELSE 0 END;
    v_new_total := v_prev_total + 1;
    v_pct := ROUND((v_new_attended::NUMERIC / v_new_total::NUMERIC) * 100, 2);
    v_is_shortage := v_pct < v_threshold;

    INSERT INTO public.attendance_summaries (
      summary_id, student_id, student_uid, subject_id, subject_code, subject_name,
      section_id, attended_classes, total_classes, percentage, threshold, is_shortage, updated_at
    ) VALUES (
      v_student_id::TEXT || '_' || p_subject_id, v_student_id, v_student_uid, p_subject_id,
      v_subject_code, v_subject_name, p_section_id, v_new_attended, v_new_total,
      v_pct, v_threshold, v_is_shortage, NOW()
    )
    ON CONFLICT (summary_id) DO UPDATE SET
      attended_classes = EXCLUDED.attended_classes,
      total_classes = EXCLUDED.total_classes,
      percentage = EXCLUDED.percentage,
      threshold = EXCLUDED.threshold,
      is_shortage = EXCLUDED.is_shortage,
      updated_at = NOW();

    IF v_is_shortage AND (NOT v_prev_shortage OR v_status = 'absent') THEN
      INSERT INTO public.notifications (
        recipient_uid, title, message, type, target_route, source_event_id
      ) VALUES (
        v_student_uid,
        'Attendance Shortage Warning',
        'Your attendance in ' || COALESCE(v_subject_code, p_subject_id) || ' is ' || v_pct::TEXT || '%, below the required ' || v_threshold::TEXT || '% threshold.',
        'attendance',
        '/student/attendance/' || p_subject_id,
        'shortage_' || v_session_id || '_' || v_student_uid::TEXT
      );
    END IF;
  END LOOP;

  INSERT INTO public.audit_logs (
    actor_uid, actor_email, actor_role, action, resource_type, resource_id, after_summary
  ) VALUES (
    v_caller.uid, v_caller.email, v_caller.role, 'MARK_ATTENDANCE_SESSION',
    'class_sessions', v_session_id,
    jsonb_build_object(
      'subjectId', p_subject_id,
      'sectionId', p_section_id,
      'date', p_date,
      'presentCount', v_present,
      'totalRecords', v_total
    )
  );

  RETURN jsonb_build_object('sessionId', v_session_id, 'recordedCount', v_total);
END;
$$;

-- -----------------------------------------------------------------------------
-- RPC: correct_attendance_record
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.correct_attendance_record(
  p_attendance_id TEXT,
  p_new_status TEXT,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller public.users%ROWTYPE;
  v_rec public.attendance%ROWTYPE;
  v_threshold NUMERIC(5, 2) := 75;
  v_delta INTEGER;
  v_attended INTEGER;
  v_total INTEGER;
  v_pct NUMERIC(5, 2);
BEGIN
  IF p_new_status NOT IN ('present', 'absent') THEN
    RAISE EXCEPTION 'Invalid attendance status.';
  END IF;
  IF LENGTH(TRIM(COALESCE(p_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Correction reason is mandatory.';
  END IF;

  SELECT * INTO v_caller FROM public.users WHERE uid = auth.uid() AND is_active = TRUE;
  IF NOT FOUND OR v_caller.role NOT IN ('teacher', 'admin') THEN
    RAISE EXCEPTION 'Unauthorized: Active teacher or admin account required.';
  END IF;

  SELECT * INTO v_rec FROM public.attendance WHERE attendance_id = p_attendance_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attendance record not found.';
  END IF;

  IF v_caller.role = 'teacher' AND NOT public.teacher_assigned_class(v_rec.section_id, v_rec.subject_id) THEN
    RAISE EXCEPTION 'You are not authorized to correct attendance for this class.';
  END IF;

  IF v_rec.status = p_new_status THEN
    RAISE EXCEPTION 'Attendance status is already set to this value.';
  END IF;

  SELECT COALESCE(attendance_threshold, 75) INTO v_threshold
  FROM public.college_settings WHERE setting_id = 'main';

  UPDATE public.attendance
  SET status = p_new_status,
      correction_reason = p_reason,
      corrected_by = v_caller.uid,
      updated_at = NOW()
  WHERE attendance_id = p_attendance_id;

  v_delta := CASE WHEN p_new_status = 'present' THEN 1 ELSE -1 END;

  SELECT GREATEST(0, attended_classes + v_delta), total_classes
  INTO v_attended, v_total
  FROM public.attendance_summaries
  WHERE summary_id = v_rec.student_id::TEXT || '_' || v_rec.subject_id;

  IF FOUND THEN
    v_pct := CASE WHEN v_total > 0 THEN ROUND((v_attended::NUMERIC / v_total::NUMERIC) * 100, 2) ELSE 0 END;
    UPDATE public.attendance_summaries
    SET attended_classes = v_attended,
        percentage = v_pct,
        is_shortage = (v_total > 0 AND v_pct < v_threshold),
        updated_at = NOW()
    WHERE summary_id = v_rec.student_id::TEXT || '_' || v_rec.subject_id;
  END IF;

  INSERT INTO public.audit_logs (
    actor_uid, actor_email, actor_role, action, resource_type, resource_id,
    before_summary, after_summary, reason
  ) VALUES (
    v_caller.uid, v_caller.email, v_caller.role, 'CORRECT_ATTENDANCE',
    'attendance', p_attendance_id,
    jsonb_build_object('status', v_rec.status),
    jsonb_build_object('status', p_new_status),
    p_reason
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- RPC: record_offline_fee_payment
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_offline_fee_payment(
  p_fee_id TEXT,
  p_amount NUMERIC,
  p_payment_mode TEXT,
  p_receipt_reference TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller public.users%ROWTYPE;
  v_fee public.fees%ROWTYPE;
  v_tx_id TEXT;
  v_new_paid NUMERIC(12, 2);
  v_new_balance NUMERIC(12, 2);
  v_new_status TEXT;
BEGIN
  SELECT * INTO v_caller FROM public.users WHERE uid = auth.uid() AND is_active = TRUE;
  IF NOT FOUND OR v_caller.role <> 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: Active administrator account required.';
  END IF;

  IF p_payment_mode NOT IN ('cash', 'dd', 'bank_transfer', 'challan') THEN
    RAISE EXCEPTION 'Invalid offline payment mode.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.';
  END IF;

  SELECT * INTO v_fee FROM public.fees WHERE fee_id = p_fee_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Fee record not found.';
  END IF;

  IF p_amount > v_fee.balance_amount THEN
    RAISE EXCEPTION 'Payment amount exceeds remaining fee balance.';
  END IF;

  v_new_paid := ROUND(v_fee.paid_amount + p_amount, 2);
  v_new_balance := ROUND(GREATEST(0, v_fee.total_amount - v_new_paid), 2);
  v_new_status := CASE
    WHEN v_new_balance = 0 THEN 'paid'
    WHEN v_new_paid > 0 THEN 'partial'
    ELSE 'pending'
  END;

  UPDATE public.fees
  SET paid_amount = v_new_paid,
      balance_amount = v_new_balance,
      status = v_new_status,
      updated_at = NOW()
  WHERE fee_id = p_fee_id;

  v_tx_id := 'ftx-' || encode(extensions.gen_random_bytes(8), 'hex');
  INSERT INTO public.fee_transactions (
    transaction_id, fee_id, student_id, student_uid, amount, payment_mode,
    recorded_by, receipt_reference, notes
  ) VALUES (
    v_tx_id, v_fee.fee_id, v_fee.student_id, v_fee.student_uid, p_amount,
    p_payment_mode, v_caller.uid, p_receipt_reference, COALESCE(p_notes, '')
  );

  INSERT INTO public.notifications (
    recipient_uid, title, message, type, target_route, source_event_id
  ) VALUES (
    v_fee.student_uid,
    'Fee Payment Recorded',
    'Offline payment of INR ' || p_amount::TEXT || ' recorded (Receipt: ' || p_receipt_reference || ').',
    'fee',
    '/student/fees',
    'fee_tx_' || v_tx_id
  );

  INSERT INTO public.audit_logs (
    actor_uid, actor_email, actor_role, action, resource_type, resource_id,
    before_summary, after_summary, reason
  ) VALUES (
    v_caller.uid, v_caller.email, v_caller.role, 'RECORD_FEE_PAYMENT',
    'fees', p_fee_id,
    jsonb_build_object('paidAmount', v_fee.paid_amount, 'balanceAmount', v_fee.balance_amount, 'status', v_fee.status),
    jsonb_build_object('paidAmount', v_new_paid, 'balanceAmount', v_new_balance, 'status', v_new_status),
    'Receipt: ' || p_receipt_reference
  );

  RETURN jsonb_build_object(
    'transactionId', v_tx_id,
    'paidAmount', v_new_paid,
    'balanceAmount', v_new_balance,
    'status', v_new_status
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- Notification Dispatch Triggers (Notices, Assignments, Exams, Results, Events)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_notice_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> 'published' THEN
    RETURN NEW;
  END IF;

  IF NEW.target_type = 'college' THEN
    INSERT INTO public.notifications (recipient_uid, title, message, type, target_route, source_event_id)
    SELECT u.uid, 'New Notice Published', NEW.title, 'notice', '/student/notices', 'notice_' || NEW.notice_id
    FROM public.users u
    WHERE u.is_active = TRUE AND u.uid <> NEW.posted_by;
  ELSE
    INSERT INTO public.notifications (recipient_uid, title, message, type, target_route, source_event_id)
    SELECT DISTINCT s.uid, 'New Notice Published', NEW.title, 'notice', '/student/notices', 'notice_' || NEW.notice_id
    FROM public.students s
    WHERE (
      (NEW.target_type = 'department' AND s.department_id = ANY(NEW.target_ids))
      OR (NEW.target_type = 'course' AND s.course_id = ANY(NEW.target_ids))
      OR (NEW.target_type = 'semester' AND s.semester_id = ANY(NEW.target_ids))
      OR (NEW.target_type = 'section' AND s.section_id = ANY(NEW.target_ids))
    ) AND s.uid <> NEW.posted_by;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_notice ON public.notices;
CREATE TRIGGER trg_notify_notice
AFTER INSERT ON public.notices
FOR EACH ROW EXECUTE FUNCTION public.notify_on_notice_insert();

CREATE OR REPLACE FUNCTION public.notify_on_assignment_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (recipient_uid, title, message, type, target_route, source_event_id)
  SELECT s.uid, 'New Assignment Posted', NEW.title || ' (Due: ' || NEW.due_date || ')', 'assignment',
         '/student/assignments/' || NEW.assignment_id, 'assignment_' || NEW.assignment_id
  FROM public.students s
  WHERE s.section_id = NEW.section_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_assignment ON public.assignments;
CREATE TRIGGER trg_notify_assignment
AFTER INSERT ON public.assignments
FOR EACH ROW EXECUTE FUNCTION public.notify_on_assignment_insert();

CREATE OR REPLACE FUNCTION public.notify_on_examination_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (recipient_uid, title, message, type, target_route, source_event_id)
  SELECT s.uid, 'Examination Schedule Added', NEW.title || ' scheduled on ' || NEW.exam_date, 'exam',
         '/student/examinations', 'exam_' || NEW.exam_id
  FROM public.students s
  WHERE s.semester_id = NEW.semester_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_examination ON public.examinations;
CREATE TRIGGER trg_notify_examination
AFTER INSERT ON public.examinations
FOR EACH ROW EXECUTE FUNCTION public.notify_on_examination_insert();

CREATE OR REPLACE FUNCTION public.notify_on_result_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_published = TRUE AND (TG_OP = 'INSERT' OR COALESCE(OLD.is_published, FALSE) = FALSE) THEN
    INSERT INTO public.notifications (recipient_uid, title, message, type, target_route, source_event_id)
    VALUES (
      NEW.student_uid,
      'Semester Result Published',
      'Your result' || CASE WHEN NEW.subject_name IS NOT NULL THEN ' for ' || NEW.subject_name ELSE '' END || ' has been published.',
      'result',
      '/student/results',
      'result_' || NEW.result_id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_result ON public.results;
CREATE TRIGGER trg_notify_result
AFTER INSERT OR UPDATE ON public.results
FOR EACH ROW EXECUTE FUNCTION public.notify_on_result_publish();

CREATE OR REPLACE FUNCTION public.notify_on_event_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> 'published' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (recipient_uid, title, message, type, target_route, source_event_id)
  SELECT u.uid, 'Upcoming College Event', NEW.title || ' at ' || NEW.venue, 'event',
         '/student/notices', 'event_' || NEW.event_id
  FROM public.users u
  WHERE u.is_active = TRUE AND u.uid <> NEW.created_by;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_event ON public.events;
CREATE TRIGGER trg_notify_event
AFTER INSERT ON public.events
FOR EACH ROW EXECUTE FUNCTION public.notify_on_event_insert();

-- Restrict SECURITY DEFINER RPC execution strictly to authenticated callers
REVOKE ALL ON FUNCTION public.submit_attendance_session(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_attendance_session(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO authenticated;

REVOKE ALL ON FUNCTION public.correct_attendance_record(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.correct_attendance_record(TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.record_offline_fee_payment(TEXT, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_offline_fee_payment(TEXT, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;
