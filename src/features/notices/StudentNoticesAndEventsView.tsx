import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, MapPin, Megaphone } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useStudentProfile } from "@/hooks/useCollegeData";
import { getEvents, getNotices } from "@/services/notices/noticeService";
import { getBatches } from "@/services/batches/batchService";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { TableSkeleton } from "@/components/common/LoadingSkeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NativeSelect } from "@/components/ui/select";

export function StudentNoticesAndEventsView() {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: student } = useStudentProfile(uid);

  const { data: notices = [], isLoading: loadingNotices } = useQuery({
    queryKey: ["notices"],
    queryFn: getNotices,
  });

  const { data: events = [], isLoading: loadingEvents } = useQuery({
    queryKey: ["events"],
    queryFn: getEvents,
  });

  const { data: batches = [] } = useQuery({
    queryKey: ["studentBatches", uid, student?.sectionId],
    queryFn: () => getBatches({ sectionId: student!.sectionId, studentUid: uid }),
    enabled: Boolean(student?.sectionId && uid),
  });

  const studentBatchTokens = new Set(batches.map((b) => `batch:${b.batchId}`));

  const visibleNotices = notices.filter((n) => {
    if (n.status !== "published") return false;
    if (categoryFilter !== "all" && n.category !== categoryFilter) return false;
    if (n.targetType === "college") return true;
    if (!student) return false;

    const batchTargets = n.targetIds.filter((id) => id.startsWith("batch:"));
    if (batchTargets.length > 0) {
      return batchTargets.some((token) => studentBatchTokens.has(token));
    }

    return (
      n.targetIds.includes(student.departmentId) ||
      n.targetIds.includes(student.courseId) ||
      n.targetIds.includes(student.semesterId) ||
      n.targetIds.includes(student.sectionId)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices & College Events"
        description="Official institutional circulars, department announcements, and upcoming campus events."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Notices & Events" },
        ]}
      />

      <Tabs defaultValue="notices">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="notices">Notices ({visibleNotices.length})</TabsTrigger>
            <TabsTrigger value="events">Events ({events.length})</TabsTrigger>
          </TabsList>

          <div className="w-full sm:w-48">
            <NativeSelect
              aria-label="Filter notices by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="general">General</option>
              <option value="academic">Academic</option>
              <option value="exam">Examination</option>
              <option value="urgent">Urgent</option>
              <option value="event">Event</option>
            </NativeSelect>
          </div>
        </div>

        <TabsContent value="notices" className="space-y-4">
          {loadingNotices ? (
            <TableSkeleton rows={4} />
          ) : visibleNotices.length === 0 ? (
            <EmptyState
              title="No notices found"
              description="No published notices match your filter criteria."
              icon={Megaphone}
            />
          ) : (
            visibleNotices.map((notice) => (
              <Card key={notice.noticeId}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={notice.category === "urgent" ? "destructive" : "secondary"}>
                        {notice.category}
                      </Badge>
                      <Badge variant="outline">
                        {notice.targetIds.some((id) => id.startsWith("batch:"))
                          ? `Batch: ${
                              notice.targetIds
                                .filter((id) => id.startsWith("batch:"))
                                .map(
                                  (tok) =>
                                    batches.find((b) => `batch:${b.batchId}` === tok)?.name ?? "Assigned Batch"
                                )
                                .join(", ")
                            }`
                          : notice.targetType}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Published {notice.publishedAt.slice(0, 10)} by {notice.postedByName ?? "Administration"}
                    </span>
                  </div>
                  <CardTitle className="mt-1 text-base">{notice.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-sm text-muted-foreground">
                    {notice.description}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="events" className="grid gap-4 md:grid-cols-2">
          {loadingEvents ? (
            <TableSkeleton rows={3} />
          ) : events.length === 0 ? (
            <EmptyState title="No upcoming events" description="Campus events will appear here." />
          ) : (
            events.map((ev) => (
              <Card key={ev.eventId}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{ev.category}</Badge>
                    <Badge variant={ev.status === "cancelled" ? "destructive" : "success"}>
                      {ev.status}
                    </Badge>
                  </div>
                  <CardTitle className="mt-1 text-base">{ev.title}</CardTitle>
                  <CardDescription>{ev.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    <span>
                      {ev.startDateTime} to {ev.endDateTime}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span>{ev.venue}</span>
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
