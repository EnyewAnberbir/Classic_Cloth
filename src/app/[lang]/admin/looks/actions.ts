"use server";

import { updateTag } from "next/cache";
import { asAdmin, dbError, slugify, type ActionResult } from "@/lib/admin";

export type LookPieceInput = {
  product_id: string;
  color_name: string;
  image: string;
  kind: string;
  file: string;
  anchor_x: number;
  anchor_y: number;
};

export type LookInput = {
  id?: string;
  slug: string;
  number: string;
  category_id: string;
  name: string;
  tone: string;
  mood: string;
  model_image: string;
  width: number;
  height: number;
  sort: number;
  is_active: boolean;
  pieces: LookPieceInput[];
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0.5));

export async function saveLook(input: LookInput): Promise<ActionResult<{ id: string }>> {
  return asAdmin(async ({ supabase }) => {
    const name = input.name.trim();
    const slug = slugify(input.slug || name);
    if (!name || !slug) return { ok: false, error: "Give the look a name and a slug." };
    if (!input.category_id) return { ok: false, error: "Choose the room (collection) the look stands in." };
    if (!input.model_image.trim()) return { ok: false, error: "Add the full-length photograph of the look." };
    if (input.pieces.some((p) => !p.product_id)) return { ok: false, error: "Every piece needs a product." };

    const row = {
      slug,
      number: input.number.trim(),
      category_id: input.category_id,
      name,
      tone: input.tone.trim(),
      mood: input.mood.trim(),
      model_image: input.model_image.trim(),
      width: Math.max(1, Math.round(input.width) || 520),
      height: Math.max(1, Math.round(input.height) || 1024),
      sort: Math.round(Number(input.sort) || 0),
      is_active: input.is_active,
      updated_at: new Date().toISOString(),
    };
    const saved = input.id
      ? await supabase.from("looks").update(row).eq("id", input.id).select("id").single()
      : await supabase.from("looks").insert(row).select("id").single();
    if (saved.error) return { ok: false, error: dbError(saved.error)! };
    const id = saved.data.id as string;

    const del = await supabase.from("look_pieces").delete().eq("look_id", id);
    if (del.error) return { ok: false, error: dbError(del.error)! };
    if (input.pieces.length) {
      const ins = await supabase.from("look_pieces").insert(
        input.pieces.map((p, sort) => ({
          look_id: id,
          product_id: p.product_id,
          color_name: p.color_name,
          image: p.image.trim(),
          kind: p.kind.trim(),
          file: p.file.trim(),
          anchor_x: clamp01(p.anchor_x),
          anchor_y: clamp01(p.anchor_y),
          sort,
        })),
      );
      if (ins.error) return { ok: false, error: dbError(ins.error)! };
    }

    updateTag("looks");
    return { ok: true, message: input.id ? "Look saved." : "Look created.", data: { id } };
  });
}

export async function deleteLook(id: string): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("looks").delete().eq("id", id);
    if (error) return { ok: false, error: dbError(error)! };
    updateTag("looks");
    return { ok: true, message: "Look deleted." };
  });
}
