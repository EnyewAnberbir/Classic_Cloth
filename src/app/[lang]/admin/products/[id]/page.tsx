import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import type { ColorOption } from "@/lib/types";
import { PageHeader } from "../../_components/ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Edit product" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function EditProductPage({ params }: PageProps<"/[lang]/admin/products/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const [{ data: product }, { data: categories }] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_images(url, alt, sort), product_variants(color, size, stock)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categories").select("id, name").order("sort"),
  ]);
  if (!product) notFound();

  const stock: Record<string, number> = {};
  for (const v of (product.product_variants ?? []) as { color: string; size: string; stock: number }[]) {
    stock[`${v.color}|${v.size}`] = v.stock;
  }
  const images = ((product.product_images ?? []) as { url: string; alt: string; sort: number }[])
    .sort((a, b) => a.sort - b.sort)
    .map(({ url, alt }) => ({ url, alt }));

  return (
    <>
      <PageHeader eyebrow="Catalog" title={product.name} back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm
        categories={categories ?? []}
        initial={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          category_id: product.category_id,
          description: product.description,
          materials: product.materials,
          price_cents: product.price_cents,
          compare_at_cents: product.compare_at_cents,
          silhouette: product.silhouette,
          pair_silhouette: product.pair_silhouette,
          colors: (product.colors as ColorOption[]).map((c) => ({ ...c, image: c.image ?? "" })),
          sizes: product.sizes,
          tags: product.tags,
          is_active: product.is_active,
          is_featured: product.is_featured,
          is_new: product.is_new,
          images,
          stock,
        }}
      />
    </>
  );
}
