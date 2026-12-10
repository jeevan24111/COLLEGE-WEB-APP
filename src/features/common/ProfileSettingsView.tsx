import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { BellRing, KeyRound, UserCheck } from "lucide-react";
import { profileUpdateSchema } from "@/schemas";
import { useAuth } from "@/features/auth/AuthContext";
import { updateNotificationPreferences, updateOwnProfile, requestPasswordReset } from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type ProfileValues = z.infer<typeof profileUpdateSchema>;

export function ProfileAndSettingsView({
  mode,
  extraMeta,
}: {
  mode: "profile" | "settings";
  extraMeta?: Array<{ label: string; value: string }>;
}) {
  const { user, refreshUser } = useAuth();
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileUpdateSchema),
    values: {
      displayName: user?.displayName ?? "",
      phone: user?.phone ?? "",
    },
  });

  if (!user) return null;

  const onSaveProfile = async (values: ProfileValues) => {
    try {
      await updateOwnProfile(user.uid, values);
      await refreshUser();
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update profile.");
    }
  };

  const handlePasswordReset = async () => {
    try {
      await requestPasswordReset(user.email);
      toast.success(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to initiate password reset.");
    }
  };

  const handleTogglePref = async (
    key: keyof typeof user.notificationPreferences,
    value: boolean
  ) => {
    try {
      await updateNotificationPreferences(user.uid, {
        ...user.notificationPreferences,
        [key]: value,
      });
      await refreshUser();
      toast.success("Notification preferences saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save preference.");
    }
  };

  const handleEnableBrowserPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPushStatusMsg("This browser does not support native push notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setPushStatusMsg("Browser notifications enabled via Supabase Realtime alerts.");
      await handleTogglePref("push", true);
    } else {
      setPushStatusMsg("Browser notification permission was denied.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === "profile" ? "My Profile" : "Account & Notification Settings"}
        description={
          mode === "profile"
            ? "View your institutional identity and update permitted contact fields."
            : "Manage theme, password security, and notification preferences."
        }
      />

      {mode === "profile" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-primary" />
                Account Identity
              </CardTitle>
              <CardDescription>Verified institutional details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Full Name</p>
                <p className="font-semibold">{user.displayName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Institutional Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Assigned Role</p>
                <div className="mt-1">
                  <RoleBadge role={user.role} />
                </div>
              </div>
              {extraMeta?.map((m) => (
                <div key={m.label}>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                  <p className="font-medium">{m.value}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Update Contact Details</CardTitle>
              <CardDescription>
                Role, USN, and department assignments can only be updated by an administrator.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSaveProfile)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input id="displayName" {...form.register("displayName")} />
                  {form.formState.errors.displayName ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.displayName.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" placeholder="+91 98..." {...form.register("phone")} />
                </div>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Saving…" : "Save Profile"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Appearance & Security</CardTitle>
              <CardDescription>Personalize display theme and password recovery</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between rounded-md border p-3.5">
                <div>
                  <p className="text-sm font-medium">Light / Dark Theme</p>
                  <p className="text-xs text-muted-foreground">
                    Switch between academic light and dark surface palettes
                  </p>
                </div>
                <ThemeToggle />
              </div>

              <div className="flex items-center justify-between rounded-md border p-3.5">
                <div>
                  <p className="text-sm font-medium">Password Reset</p>
                  <p className="text-xs text-muted-foreground">
                    Send a Supabase Auth password reset link to {user.email}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handlePasswordReset}>
                  <KeyRound className="h-4 w-4" />
                  Send Reset Link
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control in-app and browser alert notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">In-App Notifications</p>
                  <p className="text-xs text-muted-foreground">Durable history inside portal</p>
                </div>
                <Switch
                  checked={user.notificationPreferences.inApp}
                  onCheckedChange={(v) => handleTogglePref("inApp", v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Attendance Shortage Alerts</p>
                  <p className="text-xs text-muted-foreground">Alerts when below threshold</p>
                </div>
                <Switch
                  checked={user.notificationPreferences.attendanceAlerts}
                  onCheckedChange={(v) => handleTogglePref("attendanceAlerts", v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Fee Deadline Reminders</p>
                  <p className="text-xs text-muted-foreground">Balance & due date reminders</p>
                </div>
                <Switch
                  checked={user.notificationPreferences.feeReminders}
                  onCheckedChange={(v) => handleTogglePref("feeReminders", v)}
                />
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">Browser Push Notifications</p>
                    <p className="text-xs text-muted-foreground">
                      Requires HTTPS (or localhost) and explicit browser permission
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={handleEnableBrowserPush}>
                    <BellRing className="h-4 w-4" />
                    Enable Push
                  </Button>
                </div>
                {pushStatusMsg ? (
                  <p className="text-xs text-muted-foreground">{pushStatusMsg}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

