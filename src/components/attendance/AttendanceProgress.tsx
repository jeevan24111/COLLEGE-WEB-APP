import { AlertCircle, CheckCircle2, MinusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { calculateAttendanceStats } from "@/lib/utils/attendance";
import { cn } from "@/lib/utils/cn";

interface AttendanceProgressProps {
  attended: number;
  total: number;
  threshold?: number;
  showCounts?: boolean;
}

export function AttendanceProgress({
  attended,
  total,
  threshold = 75,
  showCounts = true,
}: AttendanceProgressProps) {
  const stats = calculateAttendanceStats(attended, total, threshold);

  const barColor =
    stats.health === "good"
      ? "bg-success"
      : stats.health === "shortage"
      ? "bg-destructive"
      : "bg-muted-foreground/30";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-medium">
          {stats.health === "good" && (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              <span>{stats.percentage}%</span>
              <Badge variant="success">Eligible (≥ {threshold}%)</Badge>
            </>
          )}
          {stats.health === "shortage" && (
            <>
              <AlertCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
              <span className="text-destructive">{stats.percentage}%</span>
              <Badge variant="destructive">Shortage (&lt; {threshold}%)</Badge>
            </>
          )}
          {stats.health === "neutral" && (
            <>
              <MinusCircle className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="text-muted-foreground">No classes yet</span>
              <Badge variant="secondary">N/A</Badge>
            </>
          )}
        </div>
        {showCounts && stats.total > 0 ? (
          <span className="text-muted-foreground">
            {stats.attended} / {stats.total} classes
          </span>
        ) : null}
      </div>

      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuenow={Math.round(stats.percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Attendance ${stats.percentage}%`}
      >
        <div
          className={cn("h-full transition-all duration-300", barColor)}
          style={{ width: `${Math.min(100, Math.max(0, stats.percentage))}%` }}
        />
      </div>
    </div>
  );
}

