"use server";

import { updateTag } from "next/cache";
import { asAdmin, dbError, slugify, type ActionResult } from "@/lib/admin";

export type CollectionInput = {
  id?: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  sort: number;
};

function refresh() {
  updateTag("categories");
  updateTag("products");
  updateTag("looks");
}

export async function saveCollection(input: CollectionInput): Promise<ActionResult<{ id: string }>> {
  return asAdmin(async ({ supabase }) => {
    const name = input.name.trim();
    const slug = slugify(input.slug || name);
    if (!name || !slug) return { ok: false, error: "Give the collection a name and a slug." };
    if (!/^#[0-9a-f]{6}$/i.test(input.accent)) return { ok: false, error: "The accent must be a colour like #ff5a1f." };
    const row = {
      slug,
      name,
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      accent: input.accent,
      sort: Math.round(Number(input.sort) || 0),
    };
    const saved = input.id
      ? await supabase.from("categories").update(row).eq("id", input.id).select("id").single()
      : await supabase.from("categories").insert(row).select("id").single();
    if (saved.error) return { ok: false, error: dbError(saved.error)! };
    refresh();
    return { ok: true, message: input.id ? "Collection saved." : "Collection created.", data: { id: saved.data.id } };
  });
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
    if (count) return { ok: false, error: `This collection still has ${count} products. Move or delete them first.` };
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return { ok: false, error: dbError(error)! };
    refresh();
    return { ok: true, message: "Collection deleted." };
  });
}
