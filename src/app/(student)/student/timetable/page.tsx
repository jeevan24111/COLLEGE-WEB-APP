"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/AuthContext";
import { getStudentByUid, getTimetables } from "@/services/collegeService";
import { DAY_LABELS, DAY_ORDER, getTodayDayCode, isCurrentTimeInRange } from "@/lib/utils/timetable";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function StudentTimetablePage() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const todayCode = getTodayDayCode();

  const { data: student } = useQuery({
    queryKey: ["student", uid],
    queryFn: () => getStudentByUid(uid),
    enabled: Boolean(uid),
  });

  const { data: slots = [], isLoading } = useQuery({
    queryKey: ["timetables", student?.sectionId],
    queryFn: () => getTimetables({ sectionId: student!.sectionId }),
    enabled: Boolean(student?.sectionId),
  });

  const dailySlots = slots
    .filter((s) => s.dayOfWeek === todayCode)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Timetable"
        description="Daily and weekly schedule including room allocations and any session cancellations."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Timetable" },
        ]}
      />

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : slots.length === 0 ? (
        <EmptyState
          title="No timetable published"
          description="Your section timetable has not been configured yet."
        />
      ) : (
        <Tabs defaultValue="weekly">
          <TabsList>
            <TabsTrigger value="weekly">Weekly Schedule</TabsTrigger>
            <TabsTrigger value="today">Today ({DAY_LABELS[todayCode] ?? todayCode})</TabsTrigger>
          </TabsList>

          <TabsContent value="weekly" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                      daySlots.map((slot) => {
                        const isLive = day === todayCode && isCurrentTimeInRange(slot.startTime, slot.endTime);
                        return (
                          <div
                            key={slot.slotId}
                            className={`rounded-md border p-3 text-sm ${
                              isLive ? "border-primary bg-primary/5" : ""
                            } ${slot.status === "cancelled" ? "opacity-60" : ""}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold">{slot.subjectCode}</span>
                              {slot.status === "cancelled" ? (
                                <Badge variant="destructive">Cancelled</Badge>
                              ) : isLive ? (
                                <Badge>Current</Badge>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  {slot.startTime}–{slot.endTime}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-medium">{slot.subjectName}</p>
                            <p className="text-xs text-muted-foreground">
                              {slot.teacherName} · Room {slot.room}
                            </p>
                            {slot.cancellationReason ? (
                              <p className="mt-1 text-xs text-destructive">
                                Reason: {slot.cancellationReason}
                              </p>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="today">
            {dailySlots.length === 0 ? (
              <EmptyState
                title="No classes today"
                description="Enjoy your day off or use the weekly view to review upcoming sessions."
              />
            ) : (
              <div className="space-y-3">
                {dailySlots.map((slot) => (
                  <Card key={slot.slotId}>
                    <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold">
                          {slot.subjectCode} — {slot.subjectName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Faculty: {slot.teacherName} · Venue: {slot.room}
                        </p>
                      </div>
                      <Badge variant={slot.status === "cancelled" ? "destructive" : "secondary"}>
                        {slot.startTime} – {slot.endTime}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

