"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertCircle, Trash2 } from "lucide-react";
import {
  createTimetableSlot,
  deleteTimetableSlot,
  getSections,
  getSubjects,
  getTeachers,
  getTimetables,
  toggleTimetableSlotCancellation,
} from "@/services/collegeService";
import { DAY_LABELS, DAY_ORDER, detectTimetableConflicts } from "@/lib/utils/timetable";
import type { DayOfWeek } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

export default function AdminTimetablePage() {
  const queryClient = useQueryClient();
  const { data: slots = [] } = useQuery({ queryKey: ["timetables"], queryFn: () => getTimetables() });
  const { data: sections = [] } = useQuery({ queryKey: ["sections"], queryFn: getSections });
  const { data: subjects = [] } = useQuery({ queryKey: ["subjects"], queryFn: getSubjects });
  const { data: teachers = [] } = useQuery({ queryKey: ["teachers"], queryFn: getTeachers });

  const [sectionId, setSectionId] = useState("sec-cse-5a");
  const [subjectId, setSubjectId] = useState("sub-21cs51");
  const [teacherUid, setTeacherUid] = useState("tch-uid-1");
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>("MON");
  const [startTime, setStartTime] = useState("11:15");
  const [endTime, setEndTime] = useState("12:15");
  const [room, setRoom] = useState("LH-201");

  const conflicts = detectTimetableConflicts(
    { dayOfWeek, startTime, endTime, teacherId: teacherUid, sectionId, room },
    slots
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const sec = sections.find((s) => s.sectionId === sectionId) ?? sections[0];
    const sub = subjects.find((s) => s.subjectId === subjectId) ?? subjects[0];
    const tch = teachers.find((t) => t.uid === teacherUid) ?? teachers[0];
    if (!sec || !sub || !tch) return;

    try {
      await createTimetableSlot({
        academicYearId: sec.academicYearId,
        semesterId: sec.semesterId,
        sectionId: sec.sectionId,
        sectionName: sec.name,
        dayOfWeek,
        startTime,
        endTime,
        subjectId: sub.subjectId,
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        teacherId: tch.uid,
        teacherUid: tch.uid,
        teacherName: tch.displayName,
        room: room.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["timetables"] });
      toast.success("Timetable slot added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create slot.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable Management"
        description="Schedule classes with automatic conflict validation for teachers, classrooms, and sections."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Timetable" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Timetable Slot</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="space-y-1">
                <Label>Section</Label>
                <NativeSelect value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                  {sections.map((s) => (
                    <option key={s.sectionId} value={s.sectionId}>{s.name}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Subject</Label>
                <NativeSelect value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  {subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectCode} — {s.subjectName}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Faculty</Label>
                <NativeSelect value={teacherUid} onChange={(e) => setTeacherUid(e.target.value)}>
                  {teachers.map((t) => (
                    <option key={t.uid} value={t.uid}>{t.displayName}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Day</Label>
                  <NativeSelect value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}>
                    {DAY_ORDER.map((d) => (
                      <option key={d} value={d}>{DAY_LABELS[d]}</option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1">
                  <Label>Room</Label>
                  <Input value={room} onChange={(e) => setRoom(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Start Time</Label>
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>End Time</Label>
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </div>
              </div>

              {conflicts.length > 0 ? (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Schedule Conflict Detected
                  </p>
                  {conflicts.map((c, idx) => (
                    <p key={idx}>{c.message}</p>
                  ))}
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={conflicts.length > 0}>
                Create Slot
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {slots.map((slot) => (
            <Card key={slot.slotId}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{slot.dayOfWeek}</Badge>
                    <span className="font-semibold text-sm">
                      {slot.subjectCode} — {slot.subjectName}
                    </span>
                    {slot.status === "cancelled" ? (
                      <Badge variant="destructive">Cancelled</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {slot.startTime}–{slot.endTime} · {slot.sectionName} · {slot.teacherName} · Room {slot.room}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await toggleTimetableSlotCancellation(
                        slot.slotId,
                        slot.status !== "cancelled",
                        "Updated by administration"
                      );
                      await queryClient.invalidateQueries({ queryKey: ["timetables"] });
                    }}
                  >
                    {slot.status === "cancelled" ? "Restore" : "Cancel Slot"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete slot"
                    onClick={async () => {
                      await deleteTimetableSlot(slot.slotId);
                      await queryClient.invalidateQueries({ queryKey: ["timetables"] });
                      toast.success("Slot removed.");
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

