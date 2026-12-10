# Testing Strategy

## Automated Test Suites

| Command | Tool | Scope |
| --- | --- | --- |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) | Strict compile-time types across `src/` and `tests/` |
| `npm run lint` | ESLint (`@eslint/js` + `typescript-eslint` + `react-hooks`) | Code quality & React hook rules |
| `npm test` | Vitest (`vitest run`) | Unit tests (`attendance`, `timetable`, `permissions`, `supabaseMappers`), React component integration (`studentAttendanceProgress`), and SQL RLS/RPC structural verification (`rlsSchema`) |
| `npm run build` | Vite (`vite build`) | Production SPA bundle compilation (`dist/`) |
| `npm run test:e2e` | Playwright (`playwright test`) | Multi-role E2E portal flows against `npm run preview` (`http://127.0.0.1:3000`) |
