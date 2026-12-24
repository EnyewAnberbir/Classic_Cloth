import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LiveOrders } from "@/components/orders/live-orders";
import { orderChannel, orderFlags } from "@/lib/order-updates";
import { createClient } from "@/lib/supabase/server";
import { OrdersView, type CustomerOrder } from "./orders-view";

export const metadata: Metadata = { title: "My orders" };

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-32 md:px-10 md:pt-44">
      <Suspense fallback={<Skeleton />}>
        <Orders />
      </Suspense>
    </div>
  );
}

type Row = {
  id: string;
  number: number;
  status: CustomerOrder["status"];
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  created_at: string;
  paid_at?: string | null;
  shipped_at?: string | null;
  fulfilled_at?: string | null;
  cancelled_at?: string | null;
  received_at?: string | null;
  payment_failed_at?: string | null;
  shipping_address: Record<string, unknown> | null;
  order_items: {
    id: string;
    name: string;
    color: string;
    size: string;
    quantity: number;
    unit_price_cents: number;
    products: { slug: string; product_images: { url: string; sort: number }[] | null } | null;
  }[];
};

async function Orders() {
  const supabase = await createClient();
  if (!supabase) redirect("/account");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const { data } = await supabase
    .from("orders")
    .select(
      // "*" rather than a column list: the step times (paid_at, …) and received_at and payment_failed_at
      // exist once the timeline and confirmation migrations have run.
      "*, order_items(id, name, color, size, quantity, unit_price_cents, products(slug, product_images(url, sort)))",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .returns<Row[]>();

  const orders: CustomerOrder[] = (data ?? []).map((o) => {
    const a = (o.shipping_address ?? {}) as Record<string, string | undefined> & { payment?: Record<string, string> };
    const flags = orderFlags(o);
    return {
      id: o.id,
      number: o.number,
      status: o.status,
      received: flags.received,
      receivedAt: flags.receivedAt,
      paymentFailedAt: flags.paymentFailedAt,
      createdAt: o.created_at,
      at: [o.created_at, o.paid_at ?? null, o.shipped_at ?? null, o.fulfilled_at ?? null],
      subtotal: o.subtotal_cents,
      shipping: o.shipping_cents,
      total: o.total_cents,
      pickup: a.delivery === "pickup",
      destination: a.delivery === "pickup" ? null : [a.address, a.city].filter(Boolean).join(", ") || null,
      payment: a.payment?.method ?? null,
      items: o.order_items.map((i) => ({
        id: i.id,
        name: i.name,
        color: i.color,
        size: i.size,
        quantity: i.quantity,
        unit: i.unit_price_cents,
        slug: i.products?.slug ?? null,
        image: [...(i.products?.product_images ?? [])].sort((x, y) => x.sort - y.sort)[0]?.url ?? null,
      })),
    };
  });

  return (
    <>
      <LiveOrders channel={orderChannel(user.id)} />
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-10">
        <div>
          <Link href="/account" className="eyebrow link text-muted">
            ← My account
          </Link>
          <h1 className="mt-4 font-serif text-[clamp(3.5rem,8vw,7rem)] leading-[0.85] tracking-[-0.02em]">My orders</h1>
        </div>
        <p className="max-w-xs text-[13px] leading-relaxed text-muted">
          Every order placed with this account: follow what is on its way, and look back on what has arrived.
        </p>
      </div>
      <OrdersView orders={orders} />
    </>
  );
}

function Skeleton() {
  return (
    <div>
      <div className="h-40 animate-pulse bg-mist" />
      <div className="mt-10 h-10 w-96 max-w-full animate-pulse bg-mist" />
      <div className="mt-8 grid gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-mist" />
        ))}
      </div>
    </div>
  );
}
