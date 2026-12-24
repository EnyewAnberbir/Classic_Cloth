import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";
import type { ColorOption } from "@/lib/types";
import { Badge, Empty, PageHeader, Thumb } from "../_components/ui";

export const metadata: Metadata = { title: "Products" };

type Row = {
  id: string;
  slug: string;
  name: string;
  price_cents: number;
  compare_at_cents: number | null;
  colors: ColorOption[];
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  updated_at: string;
  categories: { name: string } | null;
  product_images: { url: string; sort: number }[];
  product_variants: { stock: number }[];
};

export default async function ProductsPage({ searchParams }: PageProps<"/[lang]/admin/products">) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const collection = typeof sp.collection === "string" ? sp.collection : "";
  const status = typeof sp.status === "string" ? sp.status : "all";

  const { data: categories } = await supabase.from("categories").select("id, name").order("sort");

  let query = supabase
    .from("products")
    .select(
      "id, slug, name, price_cents, compare_at_cents, colors, is_active, is_featured, is_new, updated_at, categories(name), product_images(url, sort), product_variants(stock)",
    )
    .order("updated_at", { ascending: false });
  if (q) query = query.or(`name.ilike.%${q.replace(/[%,()]/g, "")}%,slug.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (collection) query = query.eq("category_id", collection);
  if (status === "active") query = query.eq("is_active", true);
  if (status === "archived") query = query.eq("is_active", false);
  const { data, error } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <PageHeader eyebrow="Catalog" title="Products">
        <Link href="/admin/products/new" className="a-btn a-btn-solid">
          New product
        </Link>
      </PageHeader>

      <form className="mb-5 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search by name or slug" className="a-input max-w-xs" />
        <select name="collection" defaultValue={collection} className="a-input w-auto">
          <option value="">All collections</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status} className="a-input w-auto">
          <option value="all">Active and archived</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
        <button className="a-btn a-btn-ghost">Filter</button>
        {(q || collection || status !== "all") && (
          <Link href="/admin/products" className="a-btn a-btn-ghost border-transparent">
            Clear
          </Link>
        )}
      </form>

      {error ? (
        <Empty>{error.message}</Empty>
      ) : rows.length === 0 ? (
        <Empty>No products match.</Empty>
      ) : (
        <div className="a-card overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Collection</th>
                <th>Colours</th>
                <th className="text-right">Stock</th>
                <th className="text-right">Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const img = [...p.product_images].sort((a, b) => a.sort - b.sort)[0]?.url ?? p.colors[0]?.image;
                const stock = p.product_variants.reduce((n, v) => n + v.stock, 0);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <Thumb src={img} />
                        <span className="min-w-0">
                          <span className="block font-medium hover:underline">{p.name}</span>
                          <span className="block text-[12px] text-muted">{p.slug}</span>
                        </span>
                      </Link>
                    </td>
                    <td>{p.categories?.name ?? "—"}</td>
                    <td>
                      <span className="flex gap-1">
                        {p.colors.slice(0, 6).map((c) => (
                          <span key={c.name} title={c.name} className="h-3.5 w-3.5 border border-line" style={{ background: c.hex }} />
                        ))}
                      </span>
                    </td>
                    <td className="text-right tabular-nums">{stock}</td>
                    <td className="text-right tabular-nums">
                      {money(p.price_cents)}
                      {p.compare_at_cents ? <span className="ml-1 text-muted line-through">{money(p.compare_at_cents)}</span> : null}
                    </td>
                    <td>
                      <span className="flex flex-wrap gap-1">
                        <Badge tone={p.is_active ? "active" : "archived"}>{p.is_active ? "Active" : "Archived"}</Badge>
                        {p.is_featured && <Badge tone="featured">Featured</Badge>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-[12px] text-muted">{rows.length} products</p>
    </>
  );
}
