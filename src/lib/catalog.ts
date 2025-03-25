import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { categories as seedCategories, products as seedProducts } from "@/data/seed";
import { resolveLooks, type Room, type ShowroomLook } from "@/data/looks";
import { createPublicClient } from "./supabase/server";
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from "./settings";
import type { Category, CategorySlug, Product } from "./types";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price_cents: number;
  compare_at_cents: number | null;
  silhouette: Product["silhouette"];
  pair_silhouette: Product["silhouette"] | null;
  colors: Product["colors"];
  sizes: string[];
  tags: string[];
  materials: string;
  is_featured: boolean;
  is_new: boolean;
  categories: { slug: CategorySlug } | null;
  product_images: { url: string; sort: number }[] | null;
};

function fromRow(r: ProductRow): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.categories?.slug ?? "men",
    description: r.description,
    priceCents: r.price_cents,
    compareAtCents: r.compare_at_cents,
    silhouette: r.silhouette,
    pairSilhouette: r.pair_silhouette,
    colors: r.colors,
    sizes: r.sizes,
    tags: r.tags,
    materials: r.materials,
    isFeatured: r.is_featured,
    isNew: r.is_new,
    images: (r.product_images ?? []).sort((a, b) => a.sort - b.sort).map((i) => i.url),
  };
}

/** All active products. Reads Supabase when configured, otherwise the seed catalog. */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const supabase = createPublicClient();
  if (!supabase) return seedProducts;

  const { data, error } = await supabase
    .from("products")
    .select("*, categories(slug), product_images(url, sort)")
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error || !data) {
    console.error("[catalog] falling back to seed data:", error?.message);
    return seedProducts;
  }
  return (data as ProductRow[]).map(fromRow);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  const supabase = createPublicClient();
  if (!supabase) return seedCategories;

  const { data, error } = await supabase
    .from("categories")
    .select("slug, name, tagline, description, accent, sort")
    .order("sort");
  if (error || !data?.length) return seedCategories;
  return data as Category[];
}

/** Store copy and settings from the CMS, with defaults for anything missing. */
export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const supabase = createPublicClient();
  if (!supabase) return DEFAULT_SETTINGS;
  const { data, error } = await supabase.from("site_settings").select("key, value");
  if (error) {
    // Before the CMS migration runs, the table does not exist: keep the defaults.
    return DEFAULT_SETTINGS;
  }
  return mergeSettings(data ?? []);
}

/** Showroom rooms: the collections, in their CMS order. */
export async function getRooms(): Promise<Room[]> {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.slug, name: c.name, line: c.tagline }));
}

type LookRow = {
  slug: string;
  number: string;
  name: string;
  tone: string;
  mood: string;
  model_image: string;
  width: number;
  height: number;
  categories: { slug: string } | null;
  look_pieces:
    | {
        color_name: string;
        image: string;
        kind: string;
        file: string;
        anchor_x: number;
        anchor_y: number;
        sort: number;
        products: { slug: string; name: string; price_cents: number } | null;
      }[]
    | null;
};

/**
 * The showroom looks, joined to the live catalog. Reads the CMS tables when they
 * exist and have looks; otherwise the photographed looks in src/data/looks.ts.
 */
export async function getLooks(): Promise<ShowroomLook[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("looks");
  cacheTag("products");

  const products = await getProducts();
  const supabase = createPublicClient();
  if (!supabase) return resolveLooks(products, seedProducts);

  const { data, error } = await supabase
    .from("looks")
    .select(
      "slug, number, name, tone, mood, model_image, width, height, sort, categories(slug), look_pieces(color_name, image, kind, file, anchor_x, anchor_y, sort, products(slug, name, price_cents))",
    )
    .eq("is_active", true)
    .order("sort");

  if (error || !data?.length) return resolveLooks(products, seedProducts);

  const bySlug = new Map([...seedProducts, ...products].map((p) => [p.slug, p]));
  return (data as unknown as LookRow[]).map((l) => ({
    id: l.slug,
    number: l.number,
    category: l.categories?.slug ?? "men",
    name: l.name,
    tone: l.tone,
    mood: l.mood,
    model: l.model_image,
    width: l.width,
    height: l.height,
    pieces: (l.look_pieces ?? [])
      .filter((p) => p.products)
      .sort((a, b) => a.sort - b.sort)
      .map((p) => {
        const ref = p.products!;
        const product = bySlug.get(ref.slug) ?? null;
        const color = product?.colors.find((c) => c.name === p.color_name) ?? null;
        return {
          id: `${l.slug}-${ref.slug}`,
          kind: p.kind,
          productSlug: ref.slug,
          colorName: p.color_name,
          image: p.image,
          file: p.file,
          anchor: [p.anchor_x, p.anchor_y] as [number, number],
          name: product?.name ?? ref.name,
          priceCents: product?.priceCents ?? ref.price_cents,
          product,
          color: color ? { ...color, image: color.image ?? p.image } : null,
        };
      }),
  }));
}

export async function getProduct(slug: string) {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}

export async function getCategory(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

export async function getProductsByCategory(slug: CategorySlug) {
  return (await getProducts()).filter((p) => p.category === slug);
}

export async function getRelated(product: Product, count = 4) {
  const all = await getProducts();
  const same = all.filter((p) => p.category === product.category && p.id !== product.id);
  const other = all.filter((p) => p.category !== product.category && p.isFeatured);
  return [...same, ...other].slice(0, count);
}
