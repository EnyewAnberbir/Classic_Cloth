import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";
import { ADMIN_CHANNEL, orderFlags } from "@/lib/order-updates";
import { LiveOrders } from "@/components/orders/live-orders";
import { Badge, Empty, PageHeader } from "../_components/ui";
import { ORDER_STATUSES, nextAction, orderLabel, orderTone, waitingOn, type OrderStatus } from "./statuses";

export const metadata: Metadata = { title: "Orders" };

type Row = {
  id: string;
  number: number;
  email: string;
  status: OrderStatus;
  total_cents: number;
  created_at: string;
  shipping_address: { name?: string; delivery?: string; area?: string; city?: string; payment?: { method?: string } | null };
  order_items: { quantity: number }[];
  /** Once the confirmation migration has run. */
  received_at?: string | null;
  payment_failed_at?: string | null;
};

const PAYMENT: Record<string, string> = { card: "Card", telebirr: "Telebirr", cbe: "CBE" };

const FILTERS: { key: string; label: string }[] = [
  { key: "", label: "All" },
  { key: "pending", label: "Awaiting payment" },
  { key: "paid", label: "To dispatch" },
  { key: "shipped", label: "On the way" },
  { key: "fulfilled", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

function ago(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 7 ? `${d} d ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// The data is per request: the header shows at once, the orders stream in.
export default function OrdersPage({ searchParams }: PageProps<"/[lang]/admin/orders">) {
  return (
    <>
      <PageHeader eyebrow="Sales" title="Orders" />
      {/* Redraws when a customer confirms a delivery or pays again. */}
      <LiveOrders channel={ADMIN_CHANNEL} />
      <Suspense fallback={<ListSkeleton />}>
        <OrdersList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="a-card h-32 animate-pulse bg-mist" />
        ))}
      </div>
      <div className="a-card h-96 animate-pulse bg-mist" />
    </div>
  );
}

async function OrdersList({ searchParams }: { searchParams: PageProps<"/[lang]/admin/orders">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (ORDER_STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  let query = supabase
    .from("orders")
    // "*": received_at and payment_failed_at exist once the confirmation migration has run.
    .select("*, order_items(quantity)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  if (q) {
    const n = Number(q.replace(/[^0-9]/g, ""));
    query = n && /^\D*\d+\D*$/.test(q) ? query.eq("number", n) : query.ilike("email", `%${q.replace(/[%,()]/g, "")}%`);
  }
  // Counts for the tiles and filters, over every order.
  const [{ data, error }, { data: all }] = await Promise.all([
    query,
    supabase.from("orders").select("status, total_cents").limit(5000),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const counts: Record<string, number> = { "": all?.length ?? 0 };
  let confirmed = 0;
  for (const o of all ?? []) {
    counts[o.status] = (counts[o.status] ?? 0) + 1;
    if (o.status === "paid" || o.status === "shipped" || o.status === "fulfilled") confirmed += o.total_cents;
  }

  const tiles = [
    { key: "pending", label: "Awaiting payment", hint: "Check the money has arrived" },
    { key: "paid", label: "To dispatch", hint: "Paid, ready to send or prepare" },
    { key: "shipped", label: "On the way", hint: "Out for delivery or at the counter" },
    { key: "fulfilled", label: "Delivered", hint: "Completed once the customer confirms" },
  ];

  return (
    <>
      {/* What needs doing */}
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map((t, i) => {
          const n = counts[t.key] ?? 0;
          const urgent = i < 2 && n > 0;
          return (
            <Link
              key={t.key}
              href={`/admin/orders?status=${t.key}`}
              className={`a-card group relative overflow-hidden p-5 transition-colors hover:border-ink ${status === t.key ? "border-ink" : ""}`}
            >
              <span className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{t.label}</span>
                {urgent && (
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d9a441] opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d9a441]" />
                  </span>
                )}
              </span>
              <span className="mt-3 block font-serif text-[2.6rem] leading-none tabular-nums">{n}</span>
              <span className="mt-2 block text-[12px] text-muted">{t.hint}</span>
              <span className="absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-ink transition-transform duration-500 group-hover:scale-x-100" />
            </Link>
          );
        })}
        <div className="a-card col-span-2 bg-ink p-5 text-paper lg:col-span-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-paper/60">Confirmed sales</span>
          <span className="mt-3 block font-serif text-[2.1rem] leading-none tabular-nums">{money(confirmed)}</span>
          <span className="mt-2 block text-[12px] text-paper/60">Paid, on the way and completed</span>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key || "all"}
            href={f.key ? `/admin/orders?status=${f.key}` : "/admin/orders"}
            className={`a-btn gap-2 ${status === f.key ? "a-btn-solid" : "a-btn-ghost"}`}
          >
            {f.label}
            <span className={`tabular-nums ${status === f.key ? "text-paper/60" : "text-muted"}`}>{counts[f.key] ?? 0}</span>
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
        <Empty>No orders{status ? " here yet" : ""}{q ? ` matching “${q}”` : ""}.</Empty>
      ) : (
        <div className="a-card overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Delivery</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Next step</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const a = o.shipping_address ?? {};
                const pickup = a.delivery === "pickup";
                const flags = orderFlags(o);
                const waiting = waitingOn(o.status, flags);
                const next = waiting ? null : nextAction(o.status, pickup);
                const pieces = o.order_items.reduce((n, i) => n + i.quantity, 0);
                const name = a.name || o.email.split("@")[0];
                return (
                  // The whole row opens the order: the number's link stretches over it.
                  <tr key={o.id} className="group relative cursor-pointer">
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/orders/${o.id}`} className="font-medium after:absolute after:inset-0 after:content-['']">
                        № {o.number}
                      </Link>
                      <span className="block text-[12px] text-muted" title={new Date(o.created_at).toLocaleString()}>
                        {ago(o.created_at)} · {pieces} {pieces === 1 ? "piece" : "pieces"}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist font-serif text-[15px] uppercase">
                          {name.slice(0, 1)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate">{name}</span>
                          <span className="block truncate text-[12px] text-muted">{o.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className="text-[13px]">
                      {pickup ? "Pickup in store" : "Home delivery"}
                      {!pickup && (a.area || a.city) && <span className="block text-[12px] text-muted">{[a.area, a.city].filter(Boolean).join(", ")}</span>}
                    </td>
                    <td className="text-[13px]">{PAYMENT[a.payment?.method ?? ""] ?? "—"}</td>
                    <td>
                      <Badge tone={orderTone(o.status, flags)}>{orderLabel(o.status, pickup, flags)}</Badge>
                    </td>
                    <td className="whitespace-nowrap text-[13px]">
                      {next ? (
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          {next}
                          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                        </span>
                      ) : (
                        <span className="text-muted">{waiting ?? "—"}</span>
                      )}
                    </td>
                    <td className="text-right tabular-nums">{money(o.total_cents)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
