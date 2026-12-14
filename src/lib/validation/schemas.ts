import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid institutional email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid registered email address."),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const noticeSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(140),
  description: z.string().trim().min(10, "Provide notice details (min 10 characters).").max(3000),
  category: z.enum(["general", "academic", "exam", "urgent", "event"]),
  targetType: z.enum(["college", "department", "course", "semester", "section", "subject"]),
  targetIds: z.array(z.string()),
  expiresAt: z.string().optional(),
});

export const assignmentSchema = z.object({
  subjectId: z.string().min(1, "Select a subject."),
  sectionId: z.string().min(1, "Select a section."),
  semesterId: z.string().min(1, "Select a semester."),
  title: z.string().trim().min(3, "Title is required.").max(140),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(3000),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid issue date."),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid due date."),
  maxMarks: z.coerce.number().min(1).max(500).optional(),
  allowSubmission: z.boolean(),
});

export const submissionSchema = z.object({
  textResponse: z.string().trim().min(5, "Enter submission notes or a document link.").max(4000),
});

export const reviewSubmissionSchema = z.object({
  marks: z.coerce.number().min(0).max(500),
  feedback: z.string().trim().min(2, "Provide brief feedback.").max(1000),
  marksReleased: z.boolean(),
});

export const attendanceCorrectionSchema = z.object({
  newStatus: z.enum(["present", "absent"]),
  reason: z.string().trim().min(5, "Correction reason is mandatory (min 5 characters).").max(300),
});

export const timetableSlotSchema = z.object({
  academicYearId: z.string().min(1),
  semesterId: z.string().min(1),
  sectionId: z.string().min(1),
  dayOfWeek: z.enum(["MON", "TUE", "WED", "THU", "FRI", "SAT"]),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format."),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format."),
  subjectId: z.string().min(1),
  teacherId: z.string().min(1),
  room: z.string().trim().min(1, "Classroom/lab is required.").max(40),
});

export const examSchema = z.object({
  title: z.string().trim().min(3).max(120),
  examType: z.enum(["internal", "semester", "practical"]),
  subjectId: z.string().min(1),
  academicYearId: z.string().min(1),
  semesterId: z.string().min(1),
  sectionId: z.string().min(1),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  venue: z.string().trim().min(2).max(80),
  instructions: z.string().trim().max(1000),
});

export const resultSchema = z.object({
  studentId: z.string().min(1),
  subjectId: z.string().min(1),
  semesterId: z.string().min(1),
  academicYearId: z.string().min(1),
  marksObtained: z.coerce.number().min(0).max(500),
  maxMarks: z.coerce.number().min(1).max(500),
  grade: z.string().trim().min(1).max(5),
  resultStatus: z.enum(["pass", "fail", "absent"]),
  isPublished: z.boolean(),
});

export const feeSchema = z.object({
  studentId: z.string().min(1),
  academicYearId: z.string().min(1),
  description: z.string().trim().min(3).max(150),
  totalAmount: z.coerce.number().positive("Total fee must be positive."),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const offlinePaymentSchema = z.object({
  amount: z.coerce.number().positive("Payment amount must be positive."),
  paymentMode: z.enum(["cash", "dd", "bank_transfer", "challan"]),
  receiptReference: z.string().trim().min(2, "Receipt/Challan reference is required.").max(80),
  notes: z.string().trim().max(300).optional(),
});

export const eventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(2000),
  venue: z.string().trim().min(2).max(100),
  startDateTime: z.string().min(1),
  endDateTime: z.string().min(1),
  category: z.enum(["academic", "cultural", "technical", "sports", "administrative"]),
  targetType: z.enum(["college", "department"]),
  targetIds: z.array(z.string()),
});

export const collegeSettingsSchema = z.object({
  collegeName: z.string().trim().min(3).max(150),
  shortName: z.string().trim().min(2).max(40),
  address: z.string().trim().min(5).max(250),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().min(4).max(12),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email(),
  website: z.string().trim().optional(),
  attendanceThreshold: z.coerce.number().min(1).max(100),
  timezone: z.string().trim().min(2),
  dateFormat: z.string().trim().min(2),
  notificationsEnabled: z.boolean(),
});

export const userProvisionSchema = z
  .object({
    displayName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
    email: z.string().trim().email("Enter a valid institutional email address."),
    password: z.string().min(8, "Initial password must be at least 8 characters."),
    role: z.enum(["student", "teacher", "admin"]),
    phone: z.string().trim().max(20).optional(),
    usn: z.string().trim().optional(),
    employeeId: z.string().trim().optional(),
    departmentId: z.string().optional(),
    courseId: z.string().optional(),
    academicYearId: z.string().optional(),
    semesterId: z.string().optional(),
    sectionId: z.string().optional(),
    admissionYear: z.coerce.number().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "student") {
      if (!data.usn || data.usn.trim().length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["usn"],
          message: "USN is required for students (at least 4 characters).",
        });
      }
      if (!data.departmentId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["departmentId"], message: "Select a department." });
      }
      if (!data.courseId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["courseId"], message: "Select a course." });
      }
      if (!data.academicYearId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["academicYearId"], message: "Select an academic year." });
      }
      if (!data.semesterId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["semesterId"], message: "Select a semester." });
      }
      if (!data.sectionId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sectionId"], message: "Select a section." });
      }
    }
    if (data.role === "teacher") {
      if (!data.employeeId || data.employeeId.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["employeeId"],
          message: "Employee ID is required for teachers (e.g. FAC-CSE-022).",
        });
      }
      if (!data.departmentId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["departmentId"], message: "Select a department." });
      }
    }
  });
