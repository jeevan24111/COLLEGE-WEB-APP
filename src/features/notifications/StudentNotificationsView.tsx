"use client";

import { PageHeader } from "@/components/common/PageHeader";
import { NotificationList } from "@/components/notifications/NotificationList";

export function StudentNotificationsView() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Attendance alerts, assignment deadlines, exam schedules, notices, and fee reminders."
        breadcrumbs={[
          { label: "Dashboard", href: "/student/dashboard" },
          { label: "Notifications" },
        ]}
      />
      <NotificationList />
    </div>
  );
}
