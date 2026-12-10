"use client";

import { useAuth } from "@/features/auth/AuthContext";
import {
  hasPermission,
  type PermissionAction,
  type ResourceName,
} from "@/lib/permissions/rbac";

export function usePermissions() {
  const { user } = useAuth();

  return {
    role: user?.role ?? null,
    can: (resource: ResourceName, action: PermissionAction) =>
      hasPermission(user?.role, resource, action),
  };
}
