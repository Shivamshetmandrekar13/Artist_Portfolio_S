import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const STORAGE_BUCKET = "paintings";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// New projects call it the "secret key"; older ones the "service_role key".
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function isAdminDbConfigured() {
  return SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("placeholder") && SECRET_KEY.length > 0;
}

let client: SupabaseClient | null = null;

/**
 * Server-only client with the secret key: it bypasses row-level security, so
 * call it only after checking the admin session (or validating an enquiry).
 */
export function adminDb(): SupabaseClient {
  if (!isAdminDbConfigured()) {
    throw new Error("SUPABASE_SECRET_KEY is not set.");
  }
  client ??= createClient(SUPABASE_URL, SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Public URL prefix of files in the paintings bucket. */
export function storagePublicPrefix() {
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/`;
}

/** Path inside the bucket for one of our own image URLs, or null for any other URL. */
export function storagePathFromUrl(url: string) {
  const prefix = storagePublicPrefix();
  return url.startsWith(prefix) ? decodeURIComponent(url.slice(prefix.length)) : null;
}
