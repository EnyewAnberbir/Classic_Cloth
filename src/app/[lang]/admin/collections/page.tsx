import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { Empty, PageHeader } from "../_components/ui";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, tagline, accent, sort, products(count)")
    .order("sort");
  const rows = (data ?? []) as unknown as {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    accent: string;
    sort: number;
    products: { count: number }[];
  }[];

  return (
    <>
      <PageHeader eyebrow="Catalog" title="Collections">
        <Link href="/admin/collections/new" className="a-btn a-btn-solid">
          New collection
        </Link>
      </PageHeader>
      <p className="mb-5 max-w-2xl text-[13px] text-muted">
        Collections group products in the store (/collections/slug) and are the rooms of the showroom, in this order.
      </p>
      {error ? (
        <Empty>{error.message}</Empty>
      ) : rows.length === 0 ? (
        <Empty>No collections yet.</Empty>
      ) : (
        <div className="a-card overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Collection</th>
                <th>Tagline</th>
                <th className="text-right">Products</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="tabular-nums text-muted">{c.sort}</td>
                  <td>
                    <Link href={`/admin/collections/${c.id}`} className="flex items-center gap-3 font-medium hover:underline">
                      <span className="h-3.5 w-3.5 border border-line" style={{ background: c.accent }} />
                      {c.name}
                      <span className="font-normal text-muted">/{c.slug}</span>
                    </Link>
                  </td>
                  <td className="text-muted">{c.tagline}</td>
                  <td className="text-right tabular-nums">{c.products?.[0]?.count ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
