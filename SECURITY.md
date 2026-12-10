# Security Architecture & Policy

## Defense in Depth
1. **No Client-Only Security**: UI navigation hiding and `RoleGuard` improve UX, while actual authorization is enforced in `firestore.rules`, `storage.rules`, and Cloud Functions (`requireActiveCaller`).
2. **Trusted Role & Activation Verification**:
   - Every Cloud Function checks `request.auth`, reads `users/{uid}`, verifies `isActive === true`, and validates `role`.
   - `firestore.rules` verifies `request.auth.token.role` / `users/{uid}.role` and prevents users from modifying their own `role`, `isActive`, or `uid` fields.
3. **IDOR Prevention**:
   - Students can only read `students`, `attendance`, `attendanceSummaries`, `results`, `fees`, `feeTransactions`, and `notifications` where `resource.data.studentUid == request.auth.uid` (or `recipientUid == request.auth.uid`).
   - Teachers can only read students in sections listed in `teacherSections/{teacherUid}_{sectionId}` and submit attendance only when `teacherAssignments/{teacherUid}_{sectionId}_{subjectId}` exists.
4. **Immutable Audit Trail**:
   - `auditLogs` allows read by `admin` only and denies all client writes (`allow write: if false`). Sensitive operations (`PROVISION_USER`, `UPDATE_USER`, `MARK_ATTENDANCE_SESSION`, `CORRECT_ATTENDANCE`, `RECORD_FEE_PAYMENT`) record actor, before/after state, and mandatory reason.
5. **Input Validation & Secure Headers**:
   - Zod schemas validate inputs in both client forms and Cloud Functions.
   - `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
6. **Push Notification Privacy**:
   - FCM push payloads contain only non-sensitive titles, summaries, and internal routes (no USN, marks, or financial details).
   - Web Push requires HTTPS (or `localhost` in dev) and user permission; users who decline are never repeatedly prompted.

