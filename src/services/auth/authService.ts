import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import { DEMO_ACCOUNTS } from "@/lib/demo/demoData";
import { getDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import { isUsingDemoAdapter } from "@/services/shared/helpers";
import { fetchUserProfile } from "@/services/users/userService";
import type { UserProfile } from "@/types/domain";

const DEMO_SESSION_UID_KEY = "gecmh_demo_session_uid";

export async function signInUser(email: string, password: string): Promise<UserProfile> {
  if (isUsingDemoAdapter()) {
    const state = getDemoState();
    const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    const matchingDemo = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      throw new Error("Invalid email or password.");
    }
    if (matchingDemo && password !== matchingDemo.password) {
      throw new Error("Invalid email or password.");
    }
    if (!matchingDemo && password.length < 6) {
      throw new Error("Invalid email or password.");
    }
    if (!user.isActive) {
      throw new Error("ACCOUNT_DISABLED");
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEMO_SESSION_UID_KEY, user.uid);
    }
    return user;
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured. Check .env.local or enable local preview mode.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message ?? "Invalid email or password.");
  }

  const profile = await fetchUserProfile(data.user.id);
  if (!profile) {
    await supabase.auth.signOut();
    throw new Error("User profile record not found in PostgreSQL.");
  }
  if (!profile.isActive) {
    await supabase.auth.signOut();
    throw new Error("ACCOUNT_DISABLED");
  }
  return profile;
}

export async function signOutUser(): Promise<void> {
  if (isUsingDemoAdapter()) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_SESSION_UID_KEY);
    }
    return;
  }
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase Authentication is not configured.");
  }
  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) {
    throw new Error(error.message);
  }
}

export function getDemoSessionUid(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(DEMO_SESSION_UID_KEY);
}

export function subscribeAuthUser(
  callback: (authUser: SupabaseAuthUser | null, profile: UserProfile | null) => void
): () => void {
  if (isUsingDemoAdapter()) {
    const uid = getDemoSessionUid();
    const profile = uid ? getDemoState().users.find((u) => u.uid === uid) ?? null : null;
    callback(null, profile);
    return () => {};
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    callback(null, null);
    return () => {};
  }

  let active = true;

  void supabase.auth.getSession().then(async ({ data }) => {
    if (!active) return;
    const sessionUser = data.session?.user ?? null;
    if (!sessionUser) {
      callback(null, null);
      return;
    }
    try {
      const profile = await fetchUserProfile(sessionUser.id);
      if (active) callback(sessionUser, profile);
    } catch {
      if (active) callback(sessionUser, null);
    }
  });

  const { data: subscriptionData } = supabase.auth.onAuthStateChange(
    async (_event, session) => {
      if (!active) return;
      const sessionUser = session?.user ?? null;
      if (!sessionUser) {
        callback(null, null);
        return;
      }
      try {
        const profile = await fetchUserProfile(sessionUser.id);
        if (active) callback(sessionUser, profile);
      } catch {
        if (active) callback(sessionUser, null);
      }
    }
  );

  return () => {
    active = false;
    subscriptionData.subscription.unsubscribe();
  };
}
