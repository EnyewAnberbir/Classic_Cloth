import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

/**
 * Supabase with the secret key: bypasses row level security. Server only (the
 * "server-only" import makes a client bundle that imports this fail to build).
 * Use it for the few things the publishable key cannot do, such as creating accounts.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY ?? "";
  if (!supabaseUrl.startsWith("http") || !secret) return null;
  return createClient(supabaseUrl, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
