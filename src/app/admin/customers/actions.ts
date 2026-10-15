"use server";

import { asAdmin, dbError, type ActionResult } from "@/lib/admin";

/** Grants or removes admin access. The database refuses an admin removing their own. */
export async function setRole(userId: string, role: "customer" | "admin"): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const { error } = await supabase.rpc("admin_set_role", { p_user: userId, p_role: role });
    if (error) return { ok: false, error: dbError(error)! };
    return { ok: true, message: role === "admin" ? "Now an admin." : "Admin access removed." };
  });
}
