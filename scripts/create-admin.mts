// Creates (or resets) an admin account. Uses SUPABASE_SECRET_KEY, so it only runs
// on your machine, never in the browser.
//
//   npm run admin:create -- <email> <password> ["Full name"]
//
// The email is confirmed immediately, added to public.admin_emails and given the
// admin role. Run the 20261209120000_admin_cms.sql migration first.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// Load .env without a dependency.
try {
  for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  // No .env: rely on the environment.
}

const [email, password, fullName = "Ethio Classic Admin"] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!email || !password) {
  console.error('Usage: npm run admin:create -- <email> <password> ["Full name"]');
  process.exit(1);
}
if (!url || !secret) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env first.");
  process.exit(1);
}

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const normalized = email.trim().toLowerCase();

async function findUser(e: string) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === e);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

// Listed first, so the sign-up trigger already makes a new account an admin.
const listed = await supabase.from("admin_emails").upsert({ email: normalized });
if (listed.error) console.warn("Could not add to admin_emails (run the migration first?):", listed.error.message);

let user = await findUser(normalized);
if (user) {
  const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
    password,
    email_confirm: true,
    user_metadata: { ...user.user_metadata, full_name: user.user_metadata?.full_name ?? fullName },
  });
  if (error) throw error;
  user = data.user;
  console.log(`Updated existing user ${normalized}: password reset and email confirmed.`);
} else {
  const { data, error } = await supabase.auth.admin.createUser({
    email: normalized,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  user = data.user;
  console.log(`Created user ${normalized}.`);
}

const profile = await supabase
  .from("profiles")
  .upsert({ id: user!.id, email: normalized, full_name: fullName, role: "admin" }, { onConflict: "id" });
if (profile.error) {
  console.warn(
    "The account exists, but the admin role could not be set yet:",
    profile.error.message,
    "\nRun supabase/migrations/20261209120000_admin_cms.sql; it promotes every email in admin_emails.",
  );
} else {
  console.log(`${normalized} is an admin. Sign in at /account/login to open the dashboard.`);
}
