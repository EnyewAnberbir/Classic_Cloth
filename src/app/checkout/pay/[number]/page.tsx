import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { orderFlags } from "@/lib/order-updates";
import { lineUsdCents, usdCents } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { PayAgain, type PayAgainOrder } from "./pay-again";

export const metadata: Metadata = { title: "Pay again" };

/** Where the customer pays again, once the store has marked an order not paid. */
export default function PayAgainPage({ params }: { params: Promise<{ number: string }> }) {
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-32 md:px-10 md:pt-40">
      <Suspense fallback={<Skeleton />}>
        <Order params={params} />
      </Suspense>
    </div>
  );
}

type Row = {
  id: string;
  number: number;
  status: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  shipping_address: { delivery?: string; payment?: { method?: string; amount_usd_cents?: number } | null } | null;
  order_items: {
    id: string;
    name: string;
    color: string;
    size: string;
    quantity: number;
    unit_price_cents: number;
    products: { product_images: { url: string; sort: number }[] | null } | null;
  }[];
};

async function Order({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const n = Number(number);
  if (!Number.isSafeInteger(n) || n <= 0) notFound();

  const supabase = await createClient();
  if (!supabase) redirect("/account");
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect(`/account/login?next=${encodeURIComponent(`/checkout/pay/${n}`)}`);

  // "*": payment_failed_at exists once the confirmation migration has run.
  const { data: o } = await supabase
    .from("orders")
    .select("*, order_items(id, name, color, size, quantity, unit_price_cents, products(product_images(url, sort)))")
    .eq("number", n)
    .eq("user_id", userId)
    .maybeSingle<Row>();
  if (!o) notFound();

  const { paymentFailedAt } = orderFlags(o);
  if (o.status !== "pending" || !paymentFailedAt) {
    return (
      <div className="border-y border-line py-32 text-center">
        <p className="eyebrow text-muted">Order № {o.number}</p>
        <p className="mt-4 font-serif text-5xl">Nothing to pay here.</p>
        <p className="mx-auto mt-4 max-w-sm text-[14px] text-muted">
          {o.status === "pending"
            ? "Your payment has been sent: the store is checking it now."
            : o.status === "cancelled"
              ? "This order was cancelled."
              : "This order is paid. Follow it on My orders."}
        </p>
        <Link href="/account/orders" className="btn btn-solid mt-10">
          View my orders
        </Link>
      </div>
    );
  }

  const address = o.shipping_address ?? {};
  const items = o.order_items.map((i) => ({
    id: i.id,
    name: i.name,
    color: i.color,
    size: i.size,
    quantity: i.quantity,
    unit: i.unit_price_cents,
    image: [...(i.products?.product_images ?? [])].sort((a, b) => a.sort - b.sort)[0]?.url ?? null,
  }));
  const order: PayAgainOrder = {
    id: o.id,
    number: o.number,
    subtotal: o.subtotal_cents,
    shipping: o.shipping_cents,
    total: o.total_cents,
    // What the customer was asked in USD at checkout; place_order() recorded it.
    totalUsd:
      address.payment?.amount_usd_cents != null
        ? Number(address.payment.amount_usd_cents)
        : items.reduce((sum, i) => sum + lineUsdCents(i.unit, i.quantity), 0) + usdCents(o.shipping_cents),
    pickup: address.delivery === "pickup",
    lastMethod: address.payment?.method ?? null,
    failedAt: paymentFailedAt,
    items,
  };
  return <PayAgain order={order} />;
}

function Skeleton() {
  return (
    <div className="grid gap-16 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="grid gap-6">
        <div className="h-28 w-80 max-w-full animate-pulse bg-mist" />
        <div className="h-24 animate-pulse bg-mist" />
        <div className="h-72 animate-pulse bg-mist" />
      </div>
      <div className="h-96 animate-pulse bg-mist" />
    </div>
  );
}
