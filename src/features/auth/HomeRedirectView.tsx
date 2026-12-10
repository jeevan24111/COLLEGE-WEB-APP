import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, getDefaultDashboardRoute } from "@/features/auth/AuthContext";
import { CollegeLandingView } from "@/features/auth/CollegeLandingView";

export function HomeRedirectView() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading || !user) return;
    if (!user.isActive) {
      navigate("/account-disabled", { replace: true });
    } else {
      navigate(getDefaultDashboardRoute(user.role), { replace: true });
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-sm text-muted-foreground">Loading College Web App…</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-sm text-muted-foreground">Opening your portal…</p>
        </div>
      </div>
    );
  }

  return <CollegeLandingView />;
}
