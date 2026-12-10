"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/AuthContext";
import { getTimetables } from "@/services/timetable/timetableService";
import { DAY_LABELS, DAY_ORDER, getTodayDayCode } from "@/lib/utils/timetable";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function TeacherTimetableView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const todayCode = getTodayDayCode();

  const { data: slots = [] } = useQuery({
    queryKey: ["timetables", "teacher", uid],
    queryFn: () => getTimetables({ teacherId: uid }),
    enabled: Boolean(uid),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Teaching Timetable"
        description="Weekly lecture and laboratory schedule across your assigned sections."
        breadcrumbs={[
          { label: "Dashboard", href: "/teacher/dashboard" },
          { label: "Timetable" },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DAY_ORDER.map((day) => {
          const daySlots = slots
            .filter((s) => s.dayOfWeek === day)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <Card key={day} className={day === todayCode ? "border-primary/50" : ""}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{DAY_LABELS[day]}</span>
                  {day === todayCode ? <Badge>Today</Badge> : null}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {daySlots.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No classes scheduled.</p>
                ) : (
                  daySlots.map((slot) => (
                    <div key={slot.slotId} className="rounded-md border p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{slot.subjectCode}</span>
                        <span className="text-xs text-muted-foreground">
                          {slot.startTime}–{slot.endTime}
                        </span>
                      </div>
                      <p className="mt-1 font-medium">{slot.subjectName}</p>
                      <p className="text-xs text-muted-foreground">
                        {slot.sectionName} · Room {slot.room}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
