import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";
import { orderFlags } from "@/lib/order-updates";
import { Badge, Empty, Notice, PageHeader } from "./_components/ui";
import { orderLabel, orderTone, type OrderStatus } from "./orders/statuses";

const LOW_STOCK = 5;

/** The start of the last thirty days, read once per request. */
function monthAgo() {
  return Date.now() - 30 * 864e5;
}

export default async function AdminHome() {
  const { supabase, profile } = await requireAdmin();

  const [orders, products, customers, lowStock, looks, recent] = await Promise.all([
    supabase.from("orders").select("status, total_cents, created_at"),
    supabase.from("products").select("is_active"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
    supabase
      .from("product_variants")
      .select("color, size, stock, products!inner(id, name, is_active)", { count: "exact" })
      .lte("stock", LOW_STOCK)
      .eq("products.is_active", true)
      .order("stock")
      .limit(8),
    supabase.from("looks").select("id", { count: "exact", head: true }),
    // "*": received_at and payment_failed_at exist once the confirmation migration has run.
    supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(8),
  ]);

  const all = orders.data ?? [];
  const counted = all.filter((o) => o.status !== "cancelled" && o.status !== "pending");
  const revenue = counted.reduce((n, o) => n + o.total_cents, 0);
  const since = monthAgo();
  const revenue30 = counted.filter((o) => new Date(o.created_at).getTime() > since).reduce((n, o) => n + o.total_cents, 0);
  const pending = all.filter((o) => o.status === "pending").length;
  const active = (products.data ?? []).filter((p) => p.is_active).length;
  const migrationMissing = Boolean(looks.error);

  const stats = [
    { label: "Revenue (paid orders)", value: money(revenue), sub: `${money(revenue30)} in the last 30 days` },
    { label: "Orders", value: String(all.length), sub: `${pending} awaiting payment`, href: "/admin/orders" },
    { label: "Products", value: String(active), sub: `${(products.data ?? []).length - active} archived`, href: "/admin/products" },
    { label: "Customers", value: String(customers.count ?? 0), sub: "with an account", href: "/admin/customers" },
  ];

  return (
    <>
      <PageHeader eyebrow="Overview" title={`Good day, ${(profile.full_name || "admin").split(" ")[0]}.`}>
        <Link href="/admin/products/new" className="a-btn a-btn-solid">
          New product
        </Link>
        <Link href="/admin/looks/new" className="a-btn a-btn-ghost">
          New look
        </Link>
      </PageHeader>

      {migrationMissing && (
        <Notice>
          The CMS tables are not in the database yet. Run <code>supabase/migrations/20261209120000_admin_cms.sql</code> and then{" "}
          <code>20261209120100_showroom_looks.sql</code> in the Supabase SQL editor.
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <p className="a-label">{s.label}</p>
              <p className="mt-2 font-serif text-4xl tabular-nums leading-none">{s.value}</p>
              <p className="mt-3 text-[12px] text-muted">{s.sub}</p>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="a-card block p-5 transition-colors hover:border-ink">
              {body}
            </Link>
          ) : (
            <div key={s.label} className="a-card p-5">
              {body}
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[15px] font-medium">Recent orders</h2>
            <Link href="/admin/orders" className="eyebrow text-muted hover:text-ink">
              All orders →
            </Link>
          </div>
          {(recent.data ?? []).length === 0 ? (
            <Empty>No orders yet.</Empty>
          ) : (
            <div className="a-card overflow-x-auto">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(recent.data ?? []).map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-4 hover:underline">
                          № {o.number}
                        </Link>
                      </td>
                      <td className="max-w-[220px] truncate">{o.email}</td>
                      <td>
                        <Badge tone={orderTone(o.status as OrderStatus, orderFlags(o))}>
                          {orderLabel(o.status as OrderStatus, o.shipping_address?.delivery === "pickup", orderFlags(o))}
                        </Badge>
                      </td>
                      <td className="text-muted">{new Date(o.created_at).toLocaleDateString()}</td>
                      <td className="text-right tabular-nums">{money(o.total_cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[15px] font-medium">Low stock</h2>
            <span className="eyebrow text-muted">{LOW_STOCK} or fewer</span>
          </div>
          {(lowStock.data ?? []).length === 0 ? (
            <Empty>Every variant is well stocked.</Empty>
          ) : (
            <ul className="a-card divide-y divide-line">
              {(lowStock.data ?? []).map((v, i) => {
                const p = v.products as unknown as { id: string; name: string };
                return (
                  <li key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]">
                    <Link href={`/admin/products/${p.id}`} className="min-w-0 truncate hover:underline">
                      {p.name}
                      <span className="text-muted">
                        {" "}
                        · {v.color} · {v.size}
                      </span>
                    </Link>
                    <Badge tone="low">{v.stock} left</Badge>
                  </li>
                );
              })}
            </ul>
          )}
          {(lowStock.count ?? 0) > 8 && <p className="mt-2 text-[12px] text-muted">and {(lowStock.count ?? 0) - 8} more.</p>}
        </section>
      </div>
    </>
  );
}
