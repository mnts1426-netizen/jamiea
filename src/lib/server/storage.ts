import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HttpError } from "./firebase-admin";

// Files live in a private Supabase Storage bucket (free tier). Only the server holds the service key;
// students get short-lived signed links to upload or open their own files.
export const BUCKET = process.env.SUPABASE_BUCKET?.trim() || "student-files";

/** The kind of key configured (never its value), for the logs when storage refuses it. */
export function keyKind(): string {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const t = k.trim().replace(/^["']+|["']+$/g, "");
  const kind = t.startsWith("sb_secret_") ? "secret" : t.startsWith("sb_publishable_") ? "publishable"
    : t.startsWith("eyJ") ? "jwt" : "other";
  return `${kind} len=${t.length} trimmed=${k.length - t.length}`;
}

let client: SupabaseClient | undefined;
export function supabaseAdmin(): SupabaseClient {
  // A value pasted with spaces, a line break or quotes around it is not a valid key: clean it.
  const clean = (v?: string) => v?.trim().replace(/^["']+|["']+$/g, "").trim();
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new HttpError(500, "storage not configured");
  return (client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}

export const bucket = () => supabaseAdmin().storage.from(BUCKET);

export async function downloadFile(path: string): Promise<Buffer> {
  const { data, error } = await bucket().download(path);
  if (error || !data) throw new HttpError(404, "file missing in storage");
  return Buffer.from(await data.arrayBuffer());
}

/** The bytes the student's folder takes in storage now, read from the storage itself. */
export async function usedBytes(uid: string): Promise<number> {
  const PAGE = 1000;
  let total = 0;
  for (let offset = 0; offset < 50 * PAGE; offset += PAGE) {
    const { data, error } = await bucket().list(`users/${uid}`, { limit: PAGE, offset });
    if (error) throw new HttpError(502, "storage unavailable");
    for (const f of data ?? []) total += Number((f.metadata as { size?: number } | null)?.size) || 0;
    if (!data || data.length < PAGE) break;
  }
  return total;
}
