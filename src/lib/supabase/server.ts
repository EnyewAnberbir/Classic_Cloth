import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

/** Session-aware client. Reads cookies, so call it inside a <Suspense> boundary. */
export async function createClient() {
  if (!isSupabaseConfigured) return null;
  const cookieStore = await cookies();
  // The auth client reads the clock (session expiry): keep it out of the prerendered shell.
  await io();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component; the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** Cookie-free client for public catalog reads that can be cached. */
export function createPublicClient() {
  if (!isSupabaseConfigured) return null;
  return createPlainClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}
