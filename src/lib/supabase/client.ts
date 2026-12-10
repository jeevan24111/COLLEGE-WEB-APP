import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfigStatus } from "@/config/college";

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const status = getSupabaseConfigStatus();
  if (!status.isConfigured) {
    return null;
  }

  if (!supabaseInstance) {
    supabaseInstance = createClient(status.url, status.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return supabaseInstance;
}
