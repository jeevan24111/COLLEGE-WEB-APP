# Testing Guide

## Test Layers

### 1. Unit & Component Integration Tests (Vitest + React Testing Library)
Tests attendance percentage & zero-class safety, exact consecutive classes recovery formula, timetable teacher/room/section conflict detection, role permission matrix, and `AttendanceProgress` UI accessibility.
```bash
npm test
```

### 2. Firestore Security Rules Unit Tests (`@firebase/rules-unit-testing`)
Tests student IDOR prevention, role escalation blocking, unpublished result protection, teacher section scoping, client attendance write blocking, and admin settings access against the Firestore Emulator (`firestore.rules`).
```bash
firebase emulators:exec --only firestore "npx tsx tests/security/firestore.rules.test.ts"
```

### 3. End-to-End Browser Tests (Playwright)
Tests Student, Teacher, and Administrator login flows, role redirection, attendance shortage banner, unauthorized route blocking, and teacher attendance marking flow.
```bash
npm run build
npm run test:e2e
```

### 4. Static Verification
```bash
npm run typecheck
npm run lint
npm run functions:build
```

