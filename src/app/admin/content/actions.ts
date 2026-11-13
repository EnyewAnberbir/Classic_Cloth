"use server";

import { updateTag } from "next/cache";
import { asAdmin, dbError, type ActionResult } from "@/lib/admin";
import { DEFAULT_SETTINGS, type SettingsKey } from "@/lib/settings";

/** Saves one settings group. Only known fields of the right type are kept. */
export async function saveSettings(key: SettingsKey, value: Record<string, unknown>): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const base = DEFAULT_SETTINGS[key] as Record<string, unknown> | undefined;
    if (!base) return { ok: false, error: "Unknown settings group." };
    const clean: Record<string, unknown> = {};
    for (const [field, def] of Object.entries(base)) {
      const v = value[field];
      if (typeof def === "number") {
        const n = Math.round(Number(v));
        if (!Number.isFinite(n) || n < 0) return { ok: false, error: `“${field}” must be a positive number.` };
        clean[field] = n;
      } else {
        clean[field] = typeof v === "string" ? v.trim() : def;
      }
    }
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key, value: clean, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) return { ok: false, error: dbError(error)! };
    updateTag("settings");
    return { ok: true, message: "Saved. The store shows it now." };
  });
}
