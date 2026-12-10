"use client";

import { PageHeader } from "@/components/common/PageHeader";
import { NotificationList } from "@/components/notifications/NotificationBell";

export default function StudentNotificationsPage() {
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

