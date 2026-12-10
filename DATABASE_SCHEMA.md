# Firestore Database Schema & Indexing

All credentials are managed exclusively by **Firebase Authentication**. No passwords are stored in Firestore.

## Collections Overview

| Collection | Document ID Strategy | Key Fields | Access Policy |
| --- | --- | --- | --- |
| `users` | Firebase Auth `uid` | `uid`, `displayName`, `email`, `role`, `phone`, `isActive`, `notificationPreferences`, `createdAt`, `updatedAt` | Owner or Admin read; Function create; Owner limited profile fields update |
| `students` | `uid` | `studentId`, `uid`, `usn`, `displayName`, `email`, `departmentId`, `courseId`, `academicYearId`, `semesterId`, `sectionId`, `admissionYear`, `status` | Admin; Student (own); Teacher (assigned section via `teacherSections`) |
| `teachers` | `uid` | `teacherId`, `uid`, `employeeId`, `displayName`, `email`, `departmentId`, `assignedSubjectIds`, `status` | Active users read; Admin write |
| `departments`, `courses`, `academicYears`, `semesters`, `sections`, `subjects` | Stable slug or generated ID | Institutional codes, names, hierarchy refs, `status` | Active users read; Admin write |
| `teacherAssignments` | `${teacherUid}_${sectionId}_${subjectId}` | `teacherId`, `teacherUid`, `subjectId`, `academicYearId`, `semesterId`, `sectionId` | Active users read; Admin write |
| `teacherSections` | `${teacherUid}_${sectionId}` | `teacherUid`, `sectionId` | Rules helper lookup for section-level student read |
| `timetables` | Generated slot ID | `sectionId`, `dayOfWeek`, `startTime`, `endTime`, `subjectId`, `teacherId`, `room`, `status`, `isCancelled` | Active users read; Admin write |
| `classSessions` | `${sectionId}_${subjectId}_${date}_${HHmm}` | `sessionId`, `subjectId`, `sectionId`, `teacherUid`, `date`, `presentCount`, `absentCount` | Admin; Teacher (owner); Student (same section) |
| `attendance` | `${sessionId}_${studentId}` | `attendanceId`, `sessionId`, `studentId`, `studentUid`, `subjectId`, `sectionId`, `date`, `status`, `markedBy`, `correctionReason` | Admin; Student (own); Teacher (assigned); Writes via Cloud Function only |
| `attendanceSummaries` | `${studentId}_${subjectId}` | `attendedClasses`, `totalClasses`, `percentage`, `threshold`, `isShortage` | Admin; Student (own); Teacher (assigned); Writes via Cloud Function only |
| `examinations` | Generated ID | `title`, `examType`, `subjectId`, `semesterId`, `sectionId`, `examDate`, `startTime`, `endTime`, `venue`, `status` | Active users read; Admin write |
| `results` | Generated ID | `studentUid`, `subjectId`, `semesterId`, `marksObtained`, `maxMarks`, `grade`, `resultStatus`, `isPublished` | Admin; Student (own AND `isPublished == true`) |
| `notices` | Generated ID | `title`, `description`, `category`, `targetType`, `targetIds`, `postedBy`, `publishedAt`, `status` | Active users read; Admin or Teacher (`section`/`subject` scope) write |
| `assignments` | Generated ID | `subjectId`, `teacherUid`, `sectionId`, `title`, `dueDate`, `allowSubmission`, `attachmentRefs` | Active users read; Assigned Teacher or Admin write |
| `assignmentSubmissions` | `${assignmentId}_${studentId}` | `assignmentId`, `studentUid`, `submittedAt`, `fileRefs`, `textResponse`, `status`, `marks`, `feedback`, `marksReleased` | Admin; Student (own, cannot edit marks); Assignment Teacher (can grade) |
| `fees` | Generated ID | `studentUid`, `academicYearId`, `totalAmount`, `paidAmount`, `balanceAmount`, `dueDate`, `status` | Admin; Student (own read only) |
| `feeTransactions` | Auto ID | `feeId`, `studentUid`, `amount`, `paymentMode`, `receiptReference`, `recordedBy`, `recordedAt` | Admin; Student (own read only); Immutable |
| `events` | Generated ID | `title`, `venue`, `startDateTime`, `endDateTime`, `category`, `targetType`, `status` | Active users read; Admin write |
| `notifications` | `${sourceEventId}_${uid}` | `recipientUid`, `title`, `message`, `type`, `targetRoute`, `isRead`, `readAt`, `createdAt` | Recipient read & mark-read; Cloud Functions create only |
| `deviceTokens` | `${uid}_${suffix}` | `uid`, `token`, `platform`, `isActive`, `updatedAt` | Owner read/write |
| `auditLogs` | Auto ID | `actorUid`, `actorRole`, `action`, `resourceType`, `resourceId`, `beforeSummary`, `afterSummary`, `reason`, `createdAt` | Admin read only; Cloud Functions create only |
| `collegeSettings` | `main` | `collegeName`, `shortName`, `address`, `attendanceThreshold`, `timezone`, `dateFormat`, `notificationsEnabled` | Public read (branding on login); Admin write |

## Denormalization Strategy
Firestore does not support SQL joins. To keep dashboards fast and avoid fetching entire collections:
- `attendanceSummaries` stores pre-aggregated `attendedClasses`, `totalClasses`, and `percentage` per student-subject, updated transactionally whenever attendance is marked or corrected.
- `timetables`, `assignments`, `results`, and `fees` denormalize display fields (`subjectCode`, `subjectName`, `teacherName`, `usn`, `studentName`) so lists render in a single indexed query.

## Backup & Recovery
Schedule automated Firestore managed exports using Google Cloud Scheduler + `gcloud firestore export gs://<backup-bucket>` and maintain point-in-time recovery (PITR) on production Firestore databases.

