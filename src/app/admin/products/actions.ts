"use server";

import { updateTag } from "next/cache";
import { asAdmin, dbError, slugify, type ActionResult } from "@/lib/admin";
import type { ColorOption } from "@/lib/types";

export type ProductInput = {
  id?: string;
  slug: string;
  name: string;
  category_id: string;
  description: string;
  materials: string;
  price_cents: number;
  compare_at_cents: number | null;
  silhouette: string;
  pair_silhouette: string | null;
  colors: ColorOption[];
  sizes: string[];
  tags: string[];
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  images: { url: string; alt: string }[];
  /** Units in stock, keyed "colour|size". */
  stock: Record<string, number>;
};

function refresh() {
  updateTag("products");
  updateTag("looks");
}

export async function saveProduct(input: ProductInput): Promise<ActionResult<{ id: string }>> {
  return asAdmin(async ({ supabase }) => {
    const name = input.name.trim();
    const slug = slugify(input.slug || name);
    if (!name) return { ok: false, error: "Give the product a name." };
    if (!slug) return { ok: false, error: "Give the product a slug (letters, numbers and dashes)." };
    if (!input.category_id) return { ok: false, error: "Choose a collection." };
    if (!Number.isInteger(input.price_cents) || input.price_cents < 0) return { ok: false, error: "Enter a valid price." };
    if (input.compare_at_cents != null && (!Number.isInteger(input.compare_at_cents) || input.compare_at_cents < 0)) {
      return { ok: false, error: "Enter a valid compare-at price, or leave it empty." };
    }

    const colors = input.colors
      .map((c) => ({ name: c.name.trim(), hex: c.hex, ...(c.image?.trim() ? { image: c.image.trim() } : {}) }))
      .filter((c) => c.name);
    if (!colors.length) return { ok: false, error: "Add at least one colour." };
    if (new Set(colors.map((c) => c.name.toLowerCase())).size !== colors.length) {
      return { ok: false, error: "Two colours have the same name." };
    }
    const sizes = [...new Set(input.sizes.map((s) => s.trim()).filter(Boolean))];
    if (!sizes.length) return { ok: false, error: "Add at least one size (use “One size” for accessories)." };

    const row = {
      slug,
      name,
      category_id: input.category_id,
      description: input.description.trim(),
      materials: input.materials.trim(),
      price_cents: input.price_cents,
      compare_at_cents: input.compare_at_cents,
      silhouette: input.silhouette || "tee",
      pair_silhouette: input.pair_silhouette || null,
      colors,
      sizes,
      tags: [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))],
      is_active: input.is_active,
      is_featured: input.is_featured,
      is_new: input.is_new,
      updated_at: new Date().toISOString(),
    };

    const saved = input.id
      ? await supabase.from("products").update(row).eq("id", input.id).select("id").single()
      : await supabase.from("products").insert(row).select("id").single();
    if (saved.error) return { ok: false, error: dbError(saved.error)! };
    const id = saved.data.id as string;

    // Gallery: replaced as a whole, in the order given.
    const del = await supabase.from("product_images").delete().eq("product_id", id);
    if (del.error) return { ok: false, error: dbError(del.error)! };
    const images = input.images.filter((i) => i.url.trim());
    if (images.length) {
      const ins = await supabase
        .from("product_images")
        .insert(images.map((i, sort) => ({ product_id: id, url: i.url.trim(), alt: i.alt.trim() || name, sort })));
      if (ins.error) return { ok: false, error: dbError(ins.error)! };
    }

    // Stock: one variant per colour and size.
    const variants = colors.flatMap((c) =>
      sizes.map((s) => ({
        product_id: id,
        color: c.name,
        size: s,
        sku: `${slug}-${c.name}-${s}`.toUpperCase().replace(/[^A-Z0-9-]+/g, ""),
        stock: Math.max(0, Math.floor(Number(input.stock[`${c.name}|${s}`] ?? 0)) || 0),
      })),
    );
    const up = await supabase.from("product_variants").upsert(variants, { onConflict: "product_id,color,size" });
    if (up.error) return { ok: false, error: dbError(up.error)! };
    // Variants of colours or sizes that were removed go too (orders keep their own copy of colour and size).
    const { data: existing } = await supabase.from("product_variants").select("id, color, size").eq("product_id", id);
    const keep = new Set(variants.map((v) => `${v.color}|${v.size}`));
    const stale = (existing ?? []).filter((v) => !keep.has(`${v.color}|${v.size}`)).map((v) => v.id);
    if (stale.length) await supabase.from("product_variants").delete().in("id", stale);

    refresh();
    return { ok: true, message: input.id ? "Product saved." : "Product created.", data: { id } };
  });
}

export async function setProductActive(id: string, active: boolean): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("products").update({ is_active: active, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { ok: false, error: dbError(error)! };
    refresh();
    return { ok: true, message: active ? "Product is live in the store." : "Product archived: hidden from the store." };
  });
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) return { ok: false, error: dbError(error)! };
    refresh();
    return { ok: true, message: "Product deleted." };
  });
}
