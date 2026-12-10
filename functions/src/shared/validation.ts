import { z } from "zod";

export const provisionUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(2).max(100),
  role: z.enum(["student", "teacher", "admin"]),
  phone: z.string().max(20).optional(),
  studentProfile: z
    .object({
      usn: z.string().min(3).max(30),
      departmentId: z.string().min(1),
      courseId: z.string().min(1),
      academicYearId: z.string().min(1),
      semesterId: z.string().min(1),
      sectionId: z.string().min(1),
      admissionYear: z.number().int().min(2000).max(2100),
    })
    .optional(),
  teacherProfile: z
    .object({
      employeeId: z.string().min(2).max(30),
      departmentId: z.string().min(1),
    })
    .optional(),
});

export const updateUserStatusSchema = z.object({
  targetUid: z.string().min(1),
  isActive: z.boolean().optional(),
  role: z.enum(["student", "teacher", "admin"]).optional(),
  displayName: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).optional(),
});

export const submitAttendanceSchema = z.object({
  subjectId: z.string().min(1),
  sectionId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  topic: z.string().max(200).optional(),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        studentUid: z.string().min(1),
        usn: z.string().optional(),
        studentName: z.string().optional(),
        status: z.enum(["present", "absent"]),
      })
    )
    .min(1)
    .max(200),
});

export const correctAttendanceSchema = z.object({
  attendanceId: z.string().min(1),
  newStatus: z.enum(["present", "absent"]),
  reason: z.string().min(5).max(300),
});

export const recordFeePaymentSchema = z.object({
  feeId: z.string().min(1),
  amount: z.number().positive(),
  paymentMode: z.enum(["cash", "dd", "bank_transfer", "challan"]),
  receiptReference: z.string().min(2).max(80),
  notes: z.string().max(300).optional(),
});

