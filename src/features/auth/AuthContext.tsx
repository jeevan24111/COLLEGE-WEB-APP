import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { CollegeSettings, UserProfile, UserRole } from "@/types/domain";
import { DEFAULT_COLLEGE_SETTINGS } from "@/config/college";
import {
  getCollegeSettings,
  isUsingDemoAdapter,
  signInUser,
  signOutUser,
  subscribeAuthUser,
  fetchUserProfile,
} from "@/services/collegeService";
import { canAccessRoutePrefix, getDefaultDashboardRoute } from "@/constants/permissions";

interface AuthContextValue {
  user: UserProfile | null;
  collegeSettings: CollegeSettings;
  isLoading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshCollegeSettings: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [collegeSettings, setCollegeSettings] = useState<CollegeSettings>(DEFAULT_COLLEGE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const isDemoMode = isUsingDemoAdapter();

  const loadSettings = useCallback(async () => {
    const settings = await getCollegeSettings();
    setCollegeSettings(settings);
  }, []);

  useEffect(() => {
    loadSettings().catch(() => {});
    const unsubscribe = subscribeAuthUser((_authUser, profile) => {
      setUser(profile);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, [loadSettings]);

  const signIn = useCallback(async (email: string, password: string) => {
    const profile = await signInUser(email, password);
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!user) return;
    const latest = await fetchUserProfile(user.uid);
    if (latest) setUser(latest);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        collegeSettings,
        isLoading,
        isDemoMode,
        signIn,
        signOut,
        refreshUser,
        refreshCollegeSettings: loadSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(pathname)}`, { replace: true });
      return;
    }
    if (!user.isActive) {
      navigate("/account-disabled", { replace: true });
      return;
    }
    if (!allowedRoles.includes(user.role) || !canAccessRoutePrefix(user.role, pathname)) {
      navigate("/unauthorized", { replace: true });
    }
  }, [user, isLoading, allowedRoles, pathname, navigate]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-sm font-medium text-muted-foreground">Verifying portal access…</p>
        </div>
      </div>
    );
  }

  if (!user || !user.isActive || !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

export { getDefaultDashboardRoute };
