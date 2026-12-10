-- =============================================================================
-- seed.sql — Initial Institutional Academic Data for Supabase PostgreSQL
-- =============================================================================

INSERT INTO public.college_settings (
  setting_id, college_name, short_name, address, city, state, pincode,
  phone, email, website, logo_url, current_academic_year_id, current_semester_id,
  attendance_threshold, timezone, date_format, notifications_enabled
) VALUES (
  'main',
  'Government Engineering College, Mosalehosahalli',
  'GEC Mosalehosahalli',
  'Mosalehosahalli, Hassan District',
  'Hassan',
  'Karnataka',
  '573212',
  '+91 8172 240100',
  'principal@gecmh.ac.in',
  'https://gecmh.karnataka.gov.in',
  '/icons/icon-192.svg',
  'ay-2026-27',
  'sem-5',
  75,
  'Asia/Kolkata',
  'dd MMM yyyy',
  TRUE
) ON CONFLICT (setting_id) DO NOTHING;

INSERT INTO public.departments (department_id, name, code, hod_name, status) VALUES
  ('dept-cse', 'Computer Science & Engineering', 'CSE', 'Dr. Kavitha Rao', 'active'),
  ('dept-ece', 'Electronics & Communication Engineering', 'ECE', 'Dr. Manjunath H.', 'active'),
  ('dept-me', 'Mechanical Engineering', 'ME', 'Dr. Suresh Babu', 'active')
ON CONFLICT (department_id) DO NOTHING;

INSERT INTO public.courses (course_id, name, code, department_id, duration_years, status) VALUES
  ('course-be-cse', 'B.E. Computer Science & Engineering', 'BECSE', 'dept-cse', 4, 'active'),
  ('course-be-ece', 'B.E. Electronics & Communication', 'BEECE', 'dept-ece', 4, 'active')
ON CONFLICT (course_id) DO NOTHING;

INSERT INTO public.academic_years (academic_year_id, label, start_date, end_date, is_current, status) VALUES
  ('ay-2026-27', '2026-27', '2026-08-01', '2027-06-30', TRUE, 'active')
ON CONFLICT (academic_year_id) DO NOTHING;

INSERT INTO public.semesters (semester_id, number, label, academic_year_id, course_id, is_current, status) VALUES
  ('sem-5', 5, 'Semester 5', 'ay-2026-27', 'course-be-cse', TRUE, 'active'),
  ('sem-6', 6, 'Semester 6', 'ay-2026-27', 'course-be-cse', FALSE, 'active')
ON CONFLICT (semester_id) DO NOTHING;

INSERT INTO public.sections (section_id, name, department_id, course_id, semester_id, academic_year_id, capacity, status) VALUES
  ('sec-cse-5a', 'CSE 5A', 'dept-cse', 'course-be-cse', 'sem-5', 'ay-2026-27', 60, 'active'),
  ('sec-cse-5b', 'CSE 5B', 'dept-cse', 'course-be-cse', 'sem-5', 'ay-2026-27', 60, 'active')
ON CONFLICT (section_id) DO NOTHING;

INSERT INTO public.subjects (subject_id, subject_code, subject_name, department_id, course_id, semester_id, credits, status) VALUES
  ('sub-cs501', 'BCS501', 'Software Engineering & Project Management', 'dept-cse', 'course-be-cse', 'sem-5', 4, 'active'),
  ('sub-cs502', 'BCS502', 'Computer Networks', 'dept-cse', 'course-be-cse', 'sem-5', 4, 'active'),
  ('sub-cs503', 'BCS503', 'Theory of Computation', 'dept-cse', 'course-be-cse', 'sem-5', 4, 'active')
ON CONFLICT (subject_id) DO NOTHING;
