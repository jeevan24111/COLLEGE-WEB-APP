import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { DEMO_ACCOUNTS } from "@/lib/demo/demoData";
import { getDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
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

  const services = getFirebaseServices();
  if (!services) {
    throw new Error("Firebase is not configured. Check .env.local or enable local preview mode.");
  }

  const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  const profile = await fetchUserProfile(cred.user.uid);
  if (!profile) {
    await firebaseSignOut(services.auth);
    throw new Error("User profile record not found in Firestore.");
  }
  if (!profile.isActive) {
    await firebaseSignOut(services.auth);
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
  const services = getFirebaseServices();
  if (services) {
    await firebaseSignOut(services.auth);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    return;
  }
  const services = getFirebaseServices();
  if (!services) {
    throw new Error("Firebase Authentication is not configured.");
  }
  await sendPasswordResetEmail(services.auth, email.trim());
}

export function getDemoSessionUid(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(DEMO_SESSION_UID_KEY);
}

export function subscribeAuthUser(
  callback: (firebaseUser: FirebaseUser | null, profile: UserProfile | null) => void
): () => void {
  if (isUsingDemoAdapter()) {
    const uid = getDemoSessionUid();
    const profile = uid ? getDemoState().users.find((u) => u.uid === uid) ?? null : null;
    callback(null, profile);
    return () => {};
  }

  const services = getFirebaseServices();
  if (!services) {
    callback(null, null);
    return () => {};
  }

  return onAuthStateChanged(services.auth, async (fbUser) => {
    if (!fbUser) {
      callback(null, null);
      return;
    }
    try {
      const profile = await fetchUserProfile(fbUser.uid);
      callback(fbUser, profile);
    } catch {
      callback(fbUser, null);
    }
  });
}
