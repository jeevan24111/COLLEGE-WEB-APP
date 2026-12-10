"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import { updateCollegeSettings } from "@/services/academics/academicService";
import { collegeSettingsSchema } from "@/lib/validation/schemas";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type SettingsValues = z.infer<typeof collegeSettingsSchema>;

export function AdminSettingsView() {
  const { user, collegeSettings, refreshCollegeSettings } = useAuth();

  const form = useForm<SettingsValues>({
    resolver: zodResolver(collegeSettingsSchema),
    values: {
      collegeName: collegeSettings.collegeName,
      shortName: collegeSettings.shortName,
      address: collegeSettings.address,
      city: collegeSettings.city,
      state: collegeSettings.state,
      pincode: collegeSettings.pincode,
      phone: collegeSettings.phone,
      email: collegeSettings.email,
      website: collegeSettings.website ?? "",
      attendanceThreshold: collegeSettings.attendanceThreshold,
      timezone: collegeSettings.timezone,
      dateFormat: collegeSettings.dateFormat,
      notificationsEnabled: collegeSettings.notificationsEnabled,
    },
  });

  const onSubmit = async (values: SettingsValues) => {
    if (!user) return;
    try {
      await updateCollegeSettings(values, user);
      await refreshCollegeSettings();
      toast.success("Institution settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save college settings.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="College Settings"
        description="Configure institutional identity, contact details, attendance threshold, and regional preferences."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Settings" },
        ]}
      />

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Institutional Configuration</CardTitle>
          <CardDescription>
            Changes take effect immediately across headers, reports, and attendance compliance alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Institution Full Name</Label>
              <Input {...form.register("collegeName")} />
            </div>
            <div className="space-y-1.5">
              <Label>Short Name</Label>
              <Input {...form.register("shortName")} />
            </div>
            <div className="space-y-1.5">
              <Label>Attendance Threshold (%)</Label>
              <Input type="number" {...form.register("attendanceThreshold")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Address</Label>
              <Input {...form.register("address")} />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input {...form.register("city")} />
            </div>
            <div className="space-y-1.5">
              <Label>State</Label>
              <Input {...form.register("state")} />
            </div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <Input {...form.register("pincode")} />
            </div>
            <div className="space-y-1.5">
              <Label>Official Phone</Label>
              <Input {...form.register("phone")} />
            </div>
            <div className="space-y-1.5">
              <Label>Official Email</Label>
              <Input type="email" {...form.register("email")} />
            </div>
            <div className="space-y-1.5">
              <Label>Website</Label>
              <Input {...form.register("website")} />
            </div>
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Input {...form.register("timezone")} />
            </div>
            <div className="space-y-1.5">
              <Label>Date Format</Label>
              <Input {...form.register("dateFormat")} />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Institutional Notifications Enabled</p>
                <p className="text-xs text-muted-foreground">
                  Dispatch automated notifications for notices, attendance shortages, and fee reminders
                </p>
              </div>
              <Switch
                checked={form.watch("notificationsEnabled")}
                onCheckedChange={(v) => form.setValue("notificationsEnabled", v)}
              />
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Saving…" : "Save Institutional Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
