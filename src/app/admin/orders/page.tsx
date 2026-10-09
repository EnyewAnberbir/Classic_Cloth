import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";
import { Badge, Empty, PageHeader } from "../_components/ui";
import { ORDER_STATUSES } from "./statuses";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (ORDER_STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  let query = supabase
    .from("orders")
    .select("id, number, email, status, total_cents, created_at, shipping_address, order_items(quantity)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  if (q) {
    const n = Number(q.replace(/[^0-9]/g, ""));
    query = n && /^\D*\d+\D*$/.test(q) ? query.eq("number", n) : query.ilike("email", `%${q.replace(/[%,()]/g, "")}%`);
  }
  const { data, error } = await query;
  const rows = (data ?? []) as unknown as {
    id: string;
    number: number;
    email: string;
    status: string;
    total_cents: number;
    created_at: string;
    shipping_address: { name?: string };
    order_items: { quantity: number }[];
  }[];

  return (
    <>
      <PageHeader eyebrow="Sales" title="Orders" />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {["", ...ORDER_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/admin/orders?status=${s}` : "/admin/orders"}
            className={`a-btn ${status === s ? "a-btn-solid" : "a-btn-ghost"}`}
          >
            {s || "All"}
          </Link>
        ))}
        <form className="ml-auto flex gap-2" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Order number or email" className="a-input w-56" />
          <button className="a-btn a-btn-ghost">Search</button>
        </form>
      </div>

      {error ? (
        <Empty>{error.message}</Empty>
      ) : rows.length === 0 ? (
        <Empty>No orders{status ? ` with status “${status}”` : ""}.</Empty>
      ) : (
        <div className="a-card overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Status</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">
                      № {o.number}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap text-muted">{new Date(o.created_at).toLocaleString()}</td>
                  <td>
                    <span className="block">{o.shipping_address?.name || "—"}</span>
                    <span className="block text-[12px] text-muted">{o.email}</span>
                  </td>
                  <td className="tabular-nums">{o.order_items.reduce((n, i) => n + i.quantity, 0)}</td>
                  <td>
                    <Badge tone={o.status}>{o.status}</Badge>
                  </td>
                  <td className="text-right tabular-nums">{money(o.total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
