import { getSupabaseConfigStatus } from "@/config/college";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { AttachmentRef } from "@/types/domain";

const SNAKE_TO_CAMEL_OVERRIDES: Record<string, string> = {
  photo_url: "photoURL",
};

const CAMEL_TO_SNAKE_OVERRIDES: Record<string, string> = {
  photoURL: "photo_url",
};

export function snakeToCamelKey(key: string): string {
  if (SNAKE_TO_CAMEL_OVERRIDES[key]) return SNAKE_TO_CAMEL_OVERRIDES[key];
  return key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

export function camelToSnakeKey(key: string): string {
  if (CAMEL_TO_SNAKE_OVERRIDES[key]) return CAMEL_TO_SNAKE_OVERRIDES[key];
  return key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
}

export function mapRowToDomain<T>(row: Record<string, unknown>): T {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    mapped[snakeToCamelKey(key)] = value;
  }
  return mapped as T;
}

export function mapDomainToRow(obj: Record<string, unknown>): Record<string, unknown> {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    mapped[camelToSnakeKey(key)] = value;
  }
  return mapped;
}

export function isUsingDemoAdapter(): boolean {
  const status = getSupabaseConfigStatus();
  return !status.isConfigured && status.isDemoModeEnabled;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function randomId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function readTableAll<T>(tableName: string): Promise<T[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from(tableName).select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapRowToDomain<T>(row as Record<string, unknown>));
}

export async function upsertTableRow<T>(
  tableName: string,
  record: Record<string, unknown>,
  conflictColumn?: string
): Promise<T> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }
  const row = mapDomainToRow(record);
  const query = supabase
    .from(tableName)
    .upsert(row, conflictColumn ? { onConflict: conflictColumn } : undefined)
    .select()
    .single();
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return mapRowToDomain<T>(data as Record<string, unknown>);
}

export async function uploadAttachment(path: string, file: File): Promise<AttachmentRef> {
  if (isUsingDemoAdapter()) {
    return {
      name: file.name,
      url: URL.createObjectURL(file),
      storagePath: path,
      sizeBytes: file.size,
      mimeType: file.type,
    };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase Storage is not configured.");
  }
  const { error: uploadError } = await supabase.storage
    .from("college-attachments")
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadError) {
    throw new Error(uploadError.message);
  }
  const { data: signedData } = await supabase.storage
    .from("college-attachments")
    .createSignedUrl(path, 60 * 60 * 24 * 7);
  const url =
    signedData?.signedUrl ??
    supabase.storage.from("college-attachments").getPublicUrl(path).data.publicUrl;

  return {
    name: file.name,
    url,
    storagePath: path,
    sizeBytes: file.size,
    mimeType: file.type,
  };
}
