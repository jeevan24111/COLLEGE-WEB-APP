# Firebase Setup Guide

## 1. Create Firebase Projects (Dev / Staging / Production)
Create separate Firebase projects for `development`, `staging`, and `production` in the Firebase Console so test data and security experiments remain isolated.

## 2. Enable Required Services
1. **Authentication**: Enable **Email/Password** sign-in provider. Disable public self-registration in your app flow (accounts are created via `provisionUserAccount` Cloud Function).
2. **Cloud Firestore**: Create database in `asia-south1` (Mumbai) for lowest latency in Karnataka.
3. **Firebase Storage**: Enable default storage bucket.
4. **Cloud Functions**: Upgrade to Blaze plan for Cloud Functions v2 deployment.
5. **Cloud Messaging (FCM)**: Generate a **Web Push certificate (VAPID key)** under *Project Settings -> Cloud Messaging -> Web configuration*.
6. **App Check**: Register your web app with **reCAPTCHA v3** under *App Check* and set `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY`.
7. **Authorized Domains**: Add `localhost` (dev) and your production domain under *Authentication -> Settings -> Authorized domains*.

## 3. Environment Variables (`.env.local`)
Copy `.env.example` to `.env.local` and fill in the public Firebase web keys:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_VAPID_KEY=...
NEXT_PUBLIC_ENABLE_DEMO_MODE=false
```
> Never commit `.env.local` or any Firebase Admin SDK service account JSON file.

## 4. Local Firebase Emulator Suite
1. Install Firebase CLI (`npm i -g firebase-tools`) and ensure Java 17+ is available.
2. Start emulators:
   ```bash
   firebase emulators:start
   ```
3. Set `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` and `NEXT_PUBLIC_ENABLE_DEMO_MODE=false` in `.env.local`.
4. Seed emulator data (development only):
   ```bash
   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npm run seed:demo
   ```

## 5. Provisioning the First Production Administrator
Because public admin signup is intentionally blocked, provision the first production admin using a one-time trusted Admin SDK script in a secure operator shell (creating the Auth user, setting `{ role: "admin" }` custom claims, and creating `users/{uid}` with `isActive: true`). Subsequent accounts can be created inside `/admin/users`.

