export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/**
 * The browser-safe key. Supabase calls it the publishable key (sb_publishable_…);
 * older projects call it the anon key. Never put the secret key (sb_secret_…) in a
 * NEXT_PUBLIC_ variable: it is shipped to every visitor and Supabase refuses it
 * from a browser ("Forbidden use of secret API key in browser").
 */
const candidate =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabaseAnonKey = candidate.startsWith("sb_secret_") ? "" : candidate;

if (candidate.startsWith("sb_secret_")) {
  console.error(
    "[supabase] A secret key is set in a NEXT_PUBLIC_ variable. Use the publishable key there, " +
      "and keep the secret key in SUPABASE_SECRET_KEY (server only).",
  );
}

/** True once real Supabase keys are in .env. Until then the store runs on seed data. */
export const isSupabaseConfigured = supabaseUrl.startsWith("http") && supabaseAnonKey.length > 20;
