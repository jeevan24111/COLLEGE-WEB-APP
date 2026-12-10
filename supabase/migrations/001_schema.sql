-- =============================================================================
-- 001_schema.sql — College Web App PostgreSQL Relational Schema
-- Migrated from Cloud Firestore to Supabase PostgreSQL
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Institutional Singleton Settings
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.college_settings (
  setting_id TEXT PRIMARY KEY DEFAULT 'main',
  college_name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  website TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  current_academic_year_id TEXT NOT NULL DEFAULT 'ay-2026-27',
  current_semester_id TEXT NOT NULL DEFAULT 'sem-5',
  attendance_threshold NUMERIC(5, 2) NOT NULL DEFAULT 75 CHECK (attendance_threshold BETWEEN 1 AND 100),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  date_format TEXT NOT NULL DEFAULT 'dd MMM yyyy',
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

-- -----------------------------------------------------------------------------
-- 2. Academic Master Tables
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.departments (
  department_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  hod_name TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.courses (
  course_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  department_id TEXT NOT NULL REFERENCES public.departments(department_id) ON DELETE RESTRICT,
  duration_years INTEGER NOT NULL DEFAULT 4 CHECK (duration_years BETWEEN 1 AND 6),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.academic_years (
  academic_year_id TEXT PRIMARY KEY,
  label TEXT NOT NULL UNIQUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.semesters (
  semester_id TEXT PRIMARY KEY,
  number INTEGER NOT NULL CHECK (number BETWEEN 1 AND 12),
  label TEXT NOT NULL,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  course_id TEXT NOT NULL REFERENCES public.courses(course_id) ON DELETE RESTRICT,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sections (
  section_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  department_id TEXT NOT NULL REFERENCES public.departments(department_id) ON DELETE RESTRICT,
  course_id TEXT NOT NULL REFERENCES public.courses(course_id) ON DELETE RESTRICT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  capacity INTEGER NOT NULL DEFAULT 60 CHECK (capacity > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  subject_id TEXT PRIMARY KEY,
  subject_code TEXT NOT NULL UNIQUE,
  subject_name TEXT NOT NULL,
  department_id TEXT NOT NULL REFERENCES public.departments(department_id) ON DELETE RESTRICT,
  course_id TEXT NOT NULL REFERENCES public.courses(course_id) ON DELETE RESTRICT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  credits INTEGER NOT NULL DEFAULT 4 CHECK (credits BETWEEN 1 AND 10),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. Identity & Role Profiles (linked to auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  uid UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
  phone TEXT DEFAULT '',
  photo_url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notification_preferences JSONB NOT NULL DEFAULT '{"inApp": true, "push": false, "attendanceAlerts": true, "feeReminders": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.students (
  student_id UUID PRIMARY KEY,
  uid UUID NOT NULL UNIQUE REFERENCES public.users(uid) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  usn TEXT NOT NULL UNIQUE,
  department_id TEXT NOT NULL REFERENCES public.departments(department_id) ON DELETE RESTRICT,
  course_id TEXT NOT NULL REFERENCES public.courses(course_id) ON DELETE RESTRICT,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  admission_year INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.teachers (
  teacher_id UUID PRIMARY KEY,
  uid UUID NOT NULL UNIQUE REFERENCES public.users(uid) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  employee_id TEXT NOT NULL UNIQUE,
  department_id TEXT NOT NULL REFERENCES public.departments(department_id) ON DELETE RESTRICT,
  assigned_subject_ids TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  assignment_id TEXT PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES public.teachers(teacher_id) ON DELETE CASCADE,
  teacher_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  teacher_name TEXT,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  subject_code TEXT,
  subject_name TEXT,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  section_name TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. Timetable & Attendance
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.timetables (
  slot_id TEXT PRIMARY KEY,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE CASCADE,
  section_name TEXT,
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT')),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  subject_code TEXT,
  subject_name TEXT,
  teacher_id UUID NOT NULL REFERENCES public.teachers(teacher_id) ON DELETE RESTRICT,
  teacher_uid UUID REFERENCES public.users(uid) ON DELETE SET NULL,
  teacher_name TEXT,
  room TEXT NOT NULL,
  is_cancelled BOOLEAN NOT NULL DEFAULT FALSE,
  cancellation_reason TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.class_sessions (
  session_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  teacher_id UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  teacher_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  topic TEXT DEFAULT '',
  total_students INTEGER NOT NULL DEFAULT 0,
  present_count INTEGER NOT NULL DEFAULT 0,
  absent_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.attendance (
  attendance_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES public.class_sessions(session_id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
  student_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  usn TEXT,
  student_name TEXT,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
  marked_by UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  correction_reason TEXT,
  corrected_by UUID REFERENCES public.users(uid) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.attendance_summaries (
  summary_id TEXT PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
  student_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  subject_code TEXT,
  subject_name TEXT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  attended_classes INTEGER NOT NULL DEFAULT 0 CHECK (attended_classes >= 0),
  total_classes INTEGER NOT NULL DEFAULT 0 CHECK (total_classes >= 0),
  percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
  threshold NUMERIC(5, 2) NOT NULL DEFAULT 75,
  is_shortage BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. Examinations, Results, Notices, Assignments, Fees, Events
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.examinations (
  exam_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  exam_type TEXT NOT NULL CHECK (exam_type IN ('internal', 'semester', 'practical')),
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  subject_code TEXT,
  subject_name TEXT,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  exam_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  venue TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'updated', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.results (
  result_id TEXT PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
  student_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  usn TEXT,
  student_name TEXT,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  subject_code TEXT,
  subject_name TEXT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  marks_obtained NUMERIC(6, 2) NOT NULL CHECK (marks_obtained >= 0),
  max_marks NUMERIC(6, 2) NOT NULL CHECK (max_marks > 0),
  grade TEXT NOT NULL,
  result_status TEXT NOT NULL CHECK (result_status IN ('pass', 'fail', 'absent')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES public.users(uid) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notices (
  notice_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('general', 'academic', 'exam', 'urgent', 'event')),
  target_type TEXT NOT NULL CHECK (target_type IN ('college', 'department', 'course', 'semester', 'section', 'subject')),
  target_ids TEXT[] NOT NULL DEFAULT '{}',
  posted_by UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  posted_by_name TEXT,
  posted_by_role TEXT NOT NULL CHECK (posted_by_role IN ('student', 'teacher', 'admin')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  attachment_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assignments (
  assignment_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE RESTRICT,
  subject_code TEXT,
  subject_name TEXT,
  teacher_id UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  teacher_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  teacher_name TEXT,
  section_id TEXT NOT NULL REFERENCES public.sections(section_id) ON DELETE RESTRICT,
  section_name TEXT,
  semester_id TEXT NOT NULL REFERENCES public.semesters(semester_id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  max_marks INTEGER,
  allow_submission BOOLEAN NOT NULL DEFAULT TRUE,
  attachment_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assignment_submissions (
  submission_id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES public.assignments(assignment_id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
  student_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  student_name TEXT,
  usn TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  file_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  text_response TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('pending', 'submitted', 'late', 'reviewed')),
  feedback TEXT,
  marks NUMERIC(6, 2),
  marks_released BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_by UUID REFERENCES public.users(uid) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.fees (
  fee_id TEXT PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
  student_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  usn TEXT,
  student_name TEXT,
  academic_year_id TEXT NOT NULL REFERENCES public.academic_years(academic_year_id) ON DELETE RESTRICT,
  semester_id TEXT REFERENCES public.semesters(semester_id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_amount NUMERIC(12, 2) NOT NULL CHECK (balance_amount >= 0),
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'partial', 'pending', 'overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.fee_transactions (
  transaction_id TEXT PRIMARY KEY,
  fee_id TEXT NOT NULL REFERENCES public.fees(fee_id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
  student_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'dd', 'bank_transfer', 'challan')),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  recorded_by UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  receipt_reference TEXT NOT NULL,
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.events (
  event_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  venue TEXT NOT NULL,
  start_date_time TIMESTAMPTZ NOT NULL,
  end_date_time TIMESTAMPTZ NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('academic', 'cultural', 'technical', 'sports', 'administrative')),
  target_type TEXT NOT NULL CHECK (target_type IN ('college', 'department')),
  target_ids TEXT[] NOT NULL DEFAULT '{}',
  attachment_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'cancelled', 'completed')),
  created_by UUID NOT NULL REFERENCES public.users(uid) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  notification_id TEXT PRIMARY KEY DEFAULT ('notif-' || encode(gen_random_bytes(8), 'hex')),
  recipient_uid UUID NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('notice', 'assignment', 'exam', 'attendance', 'fee', 'event', 'result', 'system')),
  target_route TEXT NOT NULL,
  source_event_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  is_read BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  log_id TEXT PRIMARY KEY DEFAULT ('audit-' || encode(gen_random_bytes(8), 'hex')),
  actor_uid UUID REFERENCES public.users(uid) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('student', 'teacher', 'admin')),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  before_summary JSONB,
  after_summary JSONB,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 6. Performance Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_courses_department ON public.courses(department_id);
CREATE INDEX IF NOT EXISTS idx_semesters_course ON public.semesters(course_id, academic_year_id);
CREATE INDEX IF NOT EXISTS idx_sections_semester ON public.sections(semester_id, department_id);
CREATE INDEX IF NOT EXISTS idx_subjects_semester ON public.subjects(semester_id, department_id);
CREATE INDEX IF NOT EXISTS idx_students_section ON public.students(section_id);
CREATE INDEX IF NOT EXISTS idx_students_department ON public.students(department_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_teacher ON public.teacher_assignments(teacher_uid);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_scope ON public.teacher_assignments(section_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_timetables_section ON public.timetables(section_id);
CREATE INDEX IF NOT EXISTS idx_timetables_teacher ON public.timetables(teacher_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_teacher ON public.class_sessions(teacher_uid, date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_session ON public.attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student_subject ON public.attendance(student_uid, subject_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_summaries_student ON public.attendance_summaries(student_uid);
CREATE INDEX IF NOT EXISTS idx_examinations_semester ON public.examinations(semester_id);
CREATE INDEX IF NOT EXISTS idx_results_student ON public.results(student_uid, is_published);
CREATE INDEX IF NOT EXISTS idx_notices_published ON public.notices(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_assignments_section ON public.assignments(section_id);
CREATE INDEX IF NOT EXISTS idx_assignments_teacher ON public.assignments(teacher_uid);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON public.assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON public.assignment_submissions(student_uid);
CREATE INDEX IF NOT EXISTS idx_fees_student ON public.fees(student_uid);
CREATE INDEX IF NOT EXISTS idx_fee_tx_fee ON public.fee_transactions(fee_id);
CREATE INDEX IF NOT EXISTS idx_fee_tx_student ON public.fee_transactions(student_uid);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- -----------------------------------------------------------------------------
-- 7. Supabase Storage Bucket
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('college-attachments', 'college-attachments', FALSE)
ON CONFLICT (id) DO NOTHING;
