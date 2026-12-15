export type UserRole = "student" | "teacher" | "admin";

export type TimestampLike = string;

export interface NotificationPreferences {
  inApp: boolean;
  push: boolean;
  attendanceAlerts: boolean;
  feeReminders: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  phone?: string;
  photoURL?: string;
  isActive: boolean;
  notificationPreferences: NotificationPreferences;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface StudentRecord {
  studentId: string;
  uid: string;
  displayName: string;
  email: string;
  usn: string;
  departmentId: string;
  courseId: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  admissionYear: number;
  status: "active" | "inactive" | "graduated";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface TeacherRecord {
  teacherId: string;
  uid: string;
  displayName: string;
  email: string;
  employeeId: string;
  departmentId: string;
  assignedSubjectIds: string[];
  status: "active" | "inactive";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface Department {
  departmentId: string;
  name: string;
  code: string;
  hodName?: string;
  status: "active" | "inactive";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface Course {
  courseId: string;
  name: string;
  code: string;
  departmentId: string;
  durationYears: number;
  status: "active" | "inactive";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface AcademicYear {
  academicYearId: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: "active" | "archived";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface Semester {
  semesterId: string;
  number: number;
  label: string;
  academicYearId: string;
  courseId: string;
  isCurrent: boolean;
  status: "active" | "archived";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface Section {
  sectionId: string;
  name: string;
  departmentId: string;
  courseId: string;
  semesterId: string;
  academicYearId: string;
  capacity?: number;
  status: "active" | "inactive";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface Subject {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  departmentId: string;
  courseId: string;
  semesterId: string;
  credits: number;
  status: "active" | "inactive";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface TeacherAssignment {
  assignmentId: string;
  teacherId: string;
  teacherUid: string;
  teacherName?: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  sectionName?: string;
  status: "active" | "inactive";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";

export interface TimetableSlot {
  slotId: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  sectionName?: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId: string;
  teacherUid?: string;
  teacherName?: string;
  room: string;
  isCancelled?: boolean;
  cancellationReason?: string;
  status: "active" | "cancelled";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface ClassSession {
  sessionId: string;
  subjectId: string;
  sectionId: string;
  teacherId: string;
  teacherUid: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  topic?: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  status: "completed" | "cancelled";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export type AttendanceStatus = "present" | "absent";

export interface AttendanceRecord {
  attendanceId: string;
  sessionId: string;
  studentId: string;
  studentUid: string;
  usn?: string;
  studentName?: string;
  subjectId: string;
  sectionId: string;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
  markedAt: TimestampLike;
  updatedAt: TimestampLike;
  correctionReason?: string | null;
  correctedBy?: string;
}

export interface AttendanceSummary {
  summaryId: string;
  studentId: string;
  studentUid: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  sectionId: string;
  attendedClasses: number;
  totalClasses: number;
  percentage: number;
  threshold: number;
  isShortage: boolean;
  updatedAt: TimestampLike;
}

export interface Examination {
  examId: string;
  title: string;
  examType: "internal" | "semester" | "practical";
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  instructions: string;
  status: "scheduled" | "updated" | "cancelled" | "completed";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface ResultRecord {
  resultId: string;
  studentId: string;
  studentUid: string;
  usn?: string;
  studentName?: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  semesterId: string;
  academicYearId: string;
  marksObtained: number;
  maxMarks: number;
  grade: string;
  resultStatus: "pass" | "fail" | "absent";
  isPublished: boolean;
  publishedAt?: TimestampLike | null;
  publishedBy?: string | null;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface AttachmentRef {
  name: string;
  url: string;
  storagePath?: string;
  sizeBytes?: number;
  mimeType?: string;
}

export interface Notice {
  noticeId: string;
  title: string;
  description: string;
  category: "general" | "academic" | "exam" | "urgent" | "event";
  targetType: "college" | "department" | "course" | "semester" | "section" | "subject";
  targetIds: string[];
  postedBy: string;
  postedByName?: string;
  postedByRole: UserRole;
  publishedAt: TimestampLike;
  expiresAt?: TimestampLike | null;
  attachmentRefs: AttachmentRef[];
  status: "draft" | "published" | "archived";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface Assignment {
  assignmentId: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId: string;
  teacherUid: string;
  teacherName?: string;
  sectionId: string;
  sectionName?: string;
  semesterId: string;
  title: string;
  description: string;
  issueDate: string;
  dueDate: string;
  maxMarks?: number;
  allowSubmission: boolean;
  attachmentRefs: AttachmentRef[];
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
  status: "active" | "archived";
}

export interface AssignmentSubmission {
  submissionId: string;
  assignmentId: string;
  studentId: string;
  studentUid: string;
  studentName?: string;
  usn?: string;
  submittedAt: TimestampLike;
  fileRefs: AttachmentRef[];
  textResponse: string;
  status: "pending" | "submitted" | "late" | "reviewed";
  feedback?: string | null;
  marks?: number | null;
  marksReleased?: boolean;
  reviewedBy?: string | null;
  reviewedAt?: TimestampLike | null;
}

export interface FeeRecord {
  feeId: string;
  studentId: string;
  studentUid: string;
  usn?: string;
  studentName?: string;
  academicYearId: string;
  semesterId?: string;
  description: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate: string;
  status: "paid" | "partial" | "pending" | "overdue";
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface FeeTransaction {
  transactionId: string;
  feeId: string;
  studentId: string;
  studentUid: string;
  amount: number;
  paymentMode: "cash" | "dd" | "bank_transfer" | "challan";
  recordedAt: TimestampLike;
  recordedBy: string;
  receiptReference: string;
  notes?: string;
}

export interface CollegeEvent {
  eventId: string;
  title: string;
  description: string;
  venue: string;
  startDateTime: string;
  endDateTime: string;
  category: "academic" | "cultural" | "technical" | "sports" | "administrative";
  targetType: "college" | "department";
  targetIds: string[];
  attachmentRefs: AttachmentRef[];
  status: "published" | "cancelled" | "completed";
  createdBy: string;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export interface NotificationItem {
  notificationId: string;
  recipientUid: string;
  title: string;
  message: string;
  type: "notice" | "assignment" | "exam" | "attendance" | "fee" | "event" | "result" | "system";
  targetRoute: string;
  sourceEventId?: string;
  createdAt: TimestampLike;
  readAt?: TimestampLike | null;
  isRead: boolean;
}

export interface AuditLog {
  logId: string;
  actorUid: string;
  actorEmail?: string;
  actorRole: UserRole;
  action: string;
  resourceType: string;
  resourceId: string;
  beforeSummary?: Record<string, unknown> | null;
  afterSummary?: Record<string, unknown> | null;
  reason?: string | null;
  createdAt: TimestampLike;
}

export interface CollegeSettings {
  settingId: string;
  collegeName: string;
  shortName: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website?: string;
  logoUrl?: string;
  currentAcademicYearId: string;
  currentSemesterId: string;
  attendanceThreshold: number;
  timezone: string;
  dateFormat: string;
  notificationsEnabled: boolean;
  updatedAt: TimestampLike;
  updatedBy?: string;
}

export interface StudentBatch {
  batchId: string;
  name: string;
  description: string;
  sectionId: string;
  sectionName?: string;
  teacherUid: string;
  teacherName?: string;
  studentIds: string[];
  studentUids: string[];
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

