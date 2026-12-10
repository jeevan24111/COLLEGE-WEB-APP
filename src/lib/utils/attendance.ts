export type AttendanceHealth = "good" | "shortage" | "neutral";

export interface AttendanceStats {
  attended: number;
  absent: number;
  total: number;
  percentage: number;
  health: AttendanceHealth;
  isShortage: boolean;
}

export interface AdditionalClassesResult {
  classesNeeded: number;
  alreadyAchieved: boolean;
  noData: boolean;
  isImpossible: boolean;
  isValidThreshold: boolean;
  assumptionNote: string;
}

export function calculateAttendanceStats(
  attended: number,
  total: number,
  threshold = 75
): AttendanceStats {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeAttended = Math.min(safeTotal, Math.max(0, Math.floor(attended)));
  const absent = safeTotal - safeAttended;

  if (safeTotal === 0) {
    return {
      attended: 0,
      absent: 0,
      total: 0,
      percentage: 0,
      health: "neutral",
      isShortage: false,
    };
  }

  const percentage = Number(((safeAttended / safeTotal) * 100).toFixed(2));
  const isShortage = percentage < threshold;

  return {
    attended: safeAttended,
    absent,
    total: safeTotal,
    percentage,
    health: isShortage ? "shortage" : "good",
    isShortage,
  };
}

/**
 * Calculates the smallest non-negative integer x satisfying:
 * (A + x) / (T + x) >= threshold / 100
 * Assumes the student attends every consecutive upcoming class.
 */
export function calculateAdditionalClassesNeeded(
  attended: number,
  total: number,
  threshold = 75
): AdditionalClassesResult {
  const assumptionNote =
    "Assumes you attend every consecutive upcoming class without missing any session.";

  if (Number.isNaN(threshold) || threshold <= 0 || threshold > 100) {
    return {
      classesNeeded: 0,
      alreadyAchieved: false,
      noData: total <= 0,
      isImpossible: false,
      isValidThreshold: false,
      assumptionNote,
    };
  }

  const safeTotal = Math.max(0, Math.floor(total));
  const safeAttended = Math.min(safeTotal, Math.max(0, Math.floor(attended)));

  if (safeTotal === 0) {
    return {
      classesNeeded: 0,
      alreadyAchieved: false,
      noData: true,
      isImpossible: false,
      isValidThreshold: true,
      assumptionNote,
    };
  }

  const currentPct = (safeAttended / safeTotal) * 100;
  if (currentPct >= threshold) {
    return {
      classesNeeded: 0,
      alreadyAchieved: true,
      noData: false,
      isImpossible: false,
      isValidThreshold: true,
      assumptionNote,
    };
  }

  if (threshold === 100 && safeAttended < safeTotal) {
    return {
      classesNeeded: Infinity,
      alreadyAchieved: false,
      noData: false,
      isImpossible: true,
      isValidThreshold: true,
      assumptionNote,
    };
  }

  const numerator = threshold * safeTotal - 100 * safeAttended;
  const denominator = 100 - threshold;
  const classesNeeded = Math.max(0, Math.ceil(numerator / denominator));

  return {
    classesNeeded,
    alreadyAchieved: false,
    noData: false,
    isImpossible: false,
    isValidThreshold: true,
    assumptionNote,
  };
}

/**
 * Overall attendance aggregation across multiple subjects:
 * Total attended sessions divided by total held sessions (weighted by session count).
 */
export function calculateOverallAttendance(
  summaries: Array<{ attendedClasses: number; totalClasses: number }>,
  threshold = 75
): AttendanceStats {
  const totals = summaries.reduce(
    (acc, item) => {
      acc.attended += Math.max(0, item.attendedClasses);
      acc.total += Math.max(0, item.totalClasses);
      return acc;
    },
    { attended: 0, total: 0 }
  );
  return calculateAttendanceStats(totals.attended, totals.total, threshold);
}

