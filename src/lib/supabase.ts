"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The browser only uses Supabase to send a file to a one-time upload link the server made.
// The bucket stays private: the public key alone cannot read or list anything.
let client: SupabaseClient | undefined;
export function supabase(): SupabaseClient {
  return (client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }));
}
export const SUPABASE_BUCKET = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || "student-files";
