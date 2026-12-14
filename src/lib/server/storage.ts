import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HttpError } from "./firebase-admin";

// Files live in a private Supabase Storage bucket (free tier). Only the server holds the service key;
// students get short-lived signed links to upload or open their own files.
export const BUCKET = process.env.SUPABASE_BUCKET || "student-files";

let client: SupabaseClient | undefined;
export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new HttpError(500, "storage not configured");
  return (client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}

export const bucket = () => supabaseAdmin().storage.from(BUCKET);

export async function downloadFile(path: string): Promise<Buffer> {
  const { data, error } = await bucket().download(path);
  if (error || !data) throw new HttpError(404, "file missing in storage");
  return Buffer.from(await data.arrayBuffer());
}
