# Deployment Guide

## Hosting Target
Next.js App Router dynamic routes (`/student/attendance/[subjectId]`, `/student/assignments/[assignmentId]`, `/teacher/classes/[sectionId]`, `/teacher/assignments/[assignmentId]`) and security headers in `next.config.ts` require a Next.js-compatible runtime such as **Firebase App Hosting** or **Vercel** (not static-only `output: "export"`).

## Step 1: Deploy Firebase Rules, Indexes, and Cloud Functions
```bash
npm --prefix functions run build
firebase deploy --only firestore:rules,firestore:indexes,storage,functions
```

## Step 2: Configure Production Environment Variables
In your hosting provider (Firebase App Hosting / Vercel):
- Set all `NEXT_PUBLIC_FIREBASE_*` keys for the production Firebase project.
- Set `NEXT_PUBLIC_FIREBASE_VAPID_KEY` and `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY`.
- Set `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=false`.
- Set `NEXT_PUBLIC_ENABLE_DEMO_MODE=false`.

## Step 3: Build & Verify Web Application
```bash
npm run typecheck
npm run lint
npm run build
```

## Step 4: Post-Deployment Verification
1. Verify HTTPS is active (required for FCM Service Worker `/firebase-messaging-sw.js`).
2. Add production hostname to Firebase Console -> Authentication -> Authorized Domains.
3. Verify login across Admin, Teacher, and Student test accounts in production.
4. Confirm Cloud Function triggers fire on notice publication and write `notifications` + `auditLogs`.

