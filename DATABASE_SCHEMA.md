# Database Schema (Supabase PostgreSQL)

All application data is stored in **Supabase PostgreSQL** (`public` schema), defined in `supabase/migrations/001_schema.sql`, protected by Row Level Security in `002_rls_policies.sql`, and automated by PL/pgSQL RPCs and triggers in `003_functions_and_triggers.sql`.

## Core Tables

| Table | Primary Key | Foreign Keys / Key Columns | Purpose |
| --- | --- | --- | --- |
| `college_settings` | `setting_id` (`'main'`) | `attendance_threshold`, `current_academic_year_id` | Institutional configuration singleton |
| `departments` | `department_id` | `code` (UNIQUE), `hod_name`, `status` | Academic departments |
| `courses` | `course_id` | `department_id -> departments` | Degree programs |
| `academic_years` | `academic_year_id` | `label` (UNIQUE), `is_current` | Academic year calendar |
| `semesters` | `semester_id` | `academic_year_id`, `course_id`, `number` | Course semesters |
| `sections` | `section_id` | `department_id`, `course_id`, `semester_id`, `academic_year_id` | Student class sections |
| `subjects` | `subject_id` | `subject_code` (UNIQUE), `department_id`, `course_id`, `semester_id` | Course subjects & credits |
| `users` | `uid` (`REFERENCES auth.users`) | `email` (UNIQUE), `role` (`student` \| `teacher` \| `admin`), `is_active` | Base identity & notification preferences |
| `students` | `student_id` | `uid -> users`, `usn` (UNIQUE), `section_id`, `semester_id` | Student academic enrollment |
| `teachers` | `teacher_id` | `uid -> users`, `employee_id` (UNIQUE), `assigned_subject_ids` | Faculty profile & assigned subjects |
| `teacher_assignments` | `assignment_id` | `teacher_id`, `teacher_uid`, `subject_id`, `section_id` | Teaching scope enforcement |
| `timetables` | `slot_id` | `section_id`, `subject_id`, `teacher_id`, `day_of_week`, `start_time`, `end_time` | Weekly class schedule |
| `class_sessions` | `session_id` | `subject_id`, `section_id`, `teacher_uid`, `date` | Idempotent session headers |
| `attendance` | `attendance_id` | `session_id -> class_sessions`, `student_id`, `subject_id`, `status` | Per-student attendance records |
| `attendance_summaries` | `summary_id` | `student_id`, `subject_id`, `percentage`, `is_shortage` | Aggregated subject attendance percentages |
| `examinations` | `exam_id` | `subject_id`, `semester_id`, `section_id`, `exam_date` | Exam timetable & venues |
| `results` | `result_id` | `student_id`, `subject_id`, `marks_obtained`, `is_published` | Subject marks & publication state |
| `notices` | `notice_id` | `posted_by`, `target_type`, `target_ids`, `attachment_refs` | Targeted institutional notices |
| `assignments` | `assignment_id` | `subject_id`, `section_id`, `teacher_uid`, `due_date` | Coursework assignments |
| `assignment_submissions` | `submission_id` | `assignment_id`, `student_id`, `file_refs`, `marks_released` | Student submissions & grades |
| `fees` | `fee_id` | `student_id`, `total_amount`, `paid_amount`, `balance_amount`, `status` | Fee obligations |
| `fee_transactions` | `transaction_id` | `fee_id -> fees`, `amount`, `payment_mode`, `receipt_reference` | Offline payment receipts |
| `events` | `event_id` | `created_by`, `start_date_time`, `end_date_time` | Campus events |
| `notifications` | `notification_id` | `recipient_uid`, `type`, `target_route`, `is_read` | In-app notification inbox |
| `audit_logs` | `log_id` | `actor_uid`, `action`, `before_summary`, `after_summary` | Immutable compliance trail |
