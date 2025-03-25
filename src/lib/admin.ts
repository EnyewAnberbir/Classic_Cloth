import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type AdminContext = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

/**
 * The signed-in admin, or null. Every admin read and write also goes through
 * row level security (public.is_admin()), so this check is the first of two.
 */
export async function getAdmin() {
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "admin") return null;
  return { supabase, user, profile };
}

/** For pages: sends anyone who is not an admin to the sign-in page. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/account/login");
  return admin;
}

export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string };

/** For server actions: runs `fn` as the admin, or refuses. */
export async function asAdmin<T>(fn: (admin: AdminContext) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "Your session has ended, or this account is not an admin. Sign in again." };
  try {
    return await fn(admin);
  } catch (e) {
    console.error("[admin]", e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

/** Turns a Postgres error into something an editor can act on. */
export function dbError(error: { message: string; code?: string; details?: string } | null) {
  if (!error) return null;
  if (error.code === "23505") return "That slug is already used. Choose another.";
  if (error.code === "23503") return "It is still in use elsewhere (products, looks or orders), so it cannot be removed.";
  if (error.code === "42P01" || error.code === "PGRST205")
    return "A table is missing. Run supabase/migrations/20261209120000_admin_cms.sql in the Supabase SQL editor.";
  if (error.code === "42501") return "Permission denied. Is this account an admin, and has the admin migration run?";
  return error.message;
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
