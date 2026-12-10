"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Calendar, MapPin } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { createEvent, getEvents } from "@/services/collegeService";
import type { CollegeEvent } from "@/types/domain";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";

export default function AdminEventsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: events = [] } = useQuery({ queryKey: ["events"], queryFn: getEvents });

  const [title, setTitle] = useState("");
  const [venue, setVenue] = useState("Main Auditorium");
  const [startDateTime, setStartDateTime] = useState("2026-12-28T10:00");
  const [endDateTime, setEndDateTime] = useState("2026-12-28T16:00");
  const [category, setCategory] = useState<CollegeEvent["category"]>("academic");
  const [description, setDescription] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || title.trim().length < 3 || description.trim().length < 10) return;
    await createEvent(
      {
        title: title.trim(),
        description: description.trim(),
        venue: venue.trim(),
        startDateTime,
        endDateTime,
        category,
        targetType: "college",
        targetIds: [],
        attachmentRefs: [],
      },
      user
    );
    setTitle("");
    setDescription("");
    await queryClient.invalidateQueries({ queryKey: ["events"] });
    toast.success("College event published.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="College Events Management"
        description="Announce technical symposiums, workshops, cultural fests, and academic seminars."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Events" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Event</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="space-y-1">
                <Label>Event Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <NativeSelect value={category} onChange={(e) => setCategory(e.target.value as CollegeEvent["category"])}>
                  <option value="academic">Academic</option>
                  <option value="technical">Technical</option>
                  <option value="cultural">Cultural</option>
                  <option value="sports">Sports</option>
                  <option value="administrative">Administrative</option>
                </NativeSelect>
              </div>
              <div className="space-y-1">
                <Label>Venue</Label>
                <Input value={venue} onChange={(e) => setVenue(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Start Date & Time</Label>
                <Input type="datetime-local" value={startDateTime} onChange={(e) => setStartDateTime(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>End Date & Time</Label>
                <Input type="datetime-local" value={endDateTime} onChange={(e) => setEndDateTime(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Publish Event</Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {events.map((ev) => (
            <Card key={ev.eventId}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge>{ev.category}</Badge>
                  <Badge variant="success">{ev.status}</Badge>
                </div>
                <CardTitle className="mt-1 text-base">{ev.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs text-muted-foreground">
                <p>{ev.description}</p>
                <p className="flex items-center gap-1.5 pt-2">
                  <Calendar className="h-3.5 w-3.5" />
                  {ev.startDateTime} – {ev.endDateTime}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {ev.venue}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

