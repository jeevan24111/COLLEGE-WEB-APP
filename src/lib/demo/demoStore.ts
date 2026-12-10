import { createInitialDemoState, type DemoDatabaseState } from "./demoData";

const STORAGE_KEY = "gecmh_college_demo_db_v1";

let memoryState: DemoDatabaseState | null = null;

export function getDemoState(): DemoDatabaseState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memoryState = JSON.parse(raw) as DemoDatabaseState;
        return memoryState;
      }
    } catch {
      // ignore localStorage read errors
    }
  }
  if (!memoryState) {
    memoryState = createInitialDemoState();
  }
  return memoryState;
}

export function updateDemoState(
  updater: (prev: DemoDatabaseState) => DemoDatabaseState
): DemoDatabaseState {
  const current = getDemoState();
  const next = updater(structuredClone(current));
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function resetDemoState(): DemoDatabaseState {
  const fresh = createInitialDemoState();
  memoryState = fresh;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }
  return fresh;
}

