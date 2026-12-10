import { Badge } from "@/components/ui/badge";
import type { UserRole } from "@/types/domain";

const ROLE_CONFIG: Record<
  UserRole,
  { label: string; variant: "default" | "secondary" | "warning" }
> = {
  student: { label: "Student", variant: "secondary" },
  teacher: { label: "Faculty", variant: "default" },
  admin: { label: "Administrator", variant: "warning" },
};

export function RoleBadge({ role }: { role: UserRole }) {
  const cfg = ROLE_CONFIG[role];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

