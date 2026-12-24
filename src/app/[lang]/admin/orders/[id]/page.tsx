import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { money, usd } from "@/lib/format";
import { ADMIN_CHANNEL, orderFlags } from "@/lib/order-updates";
import { LiveOrders } from "@/components/orders/live-orders";
import { usdCents } from "@/lib/pricing";
import { Badge, PageHeader, Section, Thumb } from "../../_components/ui";
import { OrderControls } from "../order-controls";
import { OrderWorkflow } from "../order-workflow";
import { orderLabel, orderTone, type OrderStatus } from "../statuses";

export const metadata: Metadata = { title: "Order" };

const UUID = /^[0-9a-f-]{36}$/i;

export default function OrderPage({ params }: PageProps<"/[lang]/admin/orders/[id]">) {
  return (
    <Suspense fallback={<div className="grid gap-6"><div className="h-24 animate-pulse bg-mist" /><div className="a-card h-72 animate-pulse bg-mist" /><div className="a-card h-64 animate-pulse bg-mist" /></div>}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: { params: PageProps<"/[lang]/admin/orders/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data: o } = await supabase
    .from("orders")
    .select("*, order_items(id, product_id, name, color, size, unit_price_cents, quantity, products(slug, product_images(url, sort)))")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();

  const address = (o.shipping_address ?? {}) as Record<string, string>;
  const payment = (o.shipping_address?.payment ?? null) as Record<string, string> | null;
  const paymentLines = !payment
    ? ["Not recorded"]
    : payment.method === "card"
      ? [`Card (Stripe)`, [payment.brand?.toUpperCase(), payment.last4 && `•••• ${payment.last4}`].filter(Boolean).join(" ")]
      : payment.method === "telebirr"
        ? ["Telebirr", payment.phone]
        : payment.option === "transfer"
          ? ["CBE bank transfer", payment.reference ? `Reference ${payment.reference}` : "No reference given yet"]
          : ["CBE Birr", payment.phone];
  // What the customer was asked to pay: cards in USD, Telebirr and CBE in birr (recorded by place_order).
  const totalUsd = payment?.amount_usd_cents != null ? Number(payment.amount_usd_cents) : usdCents(o.total_cents);
  if (payment) {
    paymentLines.push(
      payment.currency === "USD"
        ? `Due ${usd(totalUsd)} (${money(o.total_cents)})`
        : `Due ${money(o.total_cents)} (${usd(totalUsd)})`,
    );
  }
  const items = (o.order_items ?? []) as {
    id: string;
    product_id: string | null;
    name: string;
    color: string;
    size: string;
    unit_price_cents: number;
    quantity: number;
    products: { slug: string; product_images: { url: string; sort: number }[] | null } | null;
  }[];
  const pickup = address.delivery === "pickup";
  const status = o.status as OrderStatus;
  const mapUrl =
    address.lat && address.lng
      ? `https://www.openstreetmap.org/?mlat=${address.lat}&mlon=${address.lng}#map=18/${address.lat}/${address.lng}`
      : undefined;
  const flags = orderFlags(o);
  const due = payment?.currency === "USD" ? `${usd(totalUsd)} (${money(o.total_cents)})` : `${money(o.total_cents)} (${usd(totalUsd)})`;

  return (
    <>
      {/* Redraws when a customer confirms a delivery or pays again. */}
      <LiveOrders channel={ADMIN_CHANNEL} />
      <PageHeader eyebrow={new Date(o.created_at).toLocaleString()} title={`Order № ${o.number}`} back={{ href: "/admin/orders", label: "Orders" }}>
        <Badge tone={orderTone(status, flags)}>{orderLabel(status, pickup, flags)}</Badge>
      </PageHeader>

      <div className="mb-6">
        <OrderWorkflow
          id={o.id}
          status={status}
          pickup={pickup}
          at={{
            placed: o.created_at,
            paid: o.paid_at,
            shipped: o.shipped_at,
            fulfilled: o.fulfilled_at,
            cancelled: o.cancelled_at,
            received: flags.receivedAt,
            paymentFailed: flags.paymentFailedAt,
          }}
          received={flags.received}
          guest={!o.user_id}
          payment={{
            method: payment?.method ?? null,
            title: paymentLines[0] ?? "Not recorded",
            detail: paymentLines.slice(1, -1).filter(Boolean) as string[],
            due,
            resubmitted: payment?.resubmitted_at ?? null,
          }}
          customer={{ name: address.name || o.email, phone: address.phone }}
          destination={pickup ? undefined : { address: [address.address, address.city].filter(Boolean).join(", "), mapUrl }}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="grid content-start gap-6">
          <Section title="Items">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Piece</th>
                  <th>Colour</th>
                  <th>Size</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <span className="flex items-center gap-3">
                        <Thumb src={[...(i.products?.product_images ?? [])].sort((a, b) => a.sort - b.sort)[0]?.url} className="h-12 w-10" />
                        {i.product_id ? (
                          <Link href={`/admin/products/${i.product_id}`} className="hover:underline">
                            {i.name}
                          </Link>
                        ) : (
                          i.name
                        )}
                      </span>
                    </td>
                    <td>{i.color}</td>
                    <td>{i.size}</td>
                    <td className="text-right tabular-nums">{i.quantity}</td>
                    <td className="text-right tabular-nums">{money(i.unit_price_cents)}</td>
                    <td className="text-right tabular-nums">{money(i.unit_price_cents * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="ml-auto mt-4 grid max-w-xs grid-cols-2 gap-y-1 text-[13px]">
              <dt className="text-muted">Subtotal</dt>
              <dd className="text-right tabular-nums">{money(o.subtotal_cents)}</dd>
              <dt className="text-muted">Shipping</dt>
              <dd className="text-right tabular-nums">{o.shipping_cents ? money(o.shipping_cents) : "Complimentary"}</dd>
              <dt className="font-medium">Total</dt>
              <dd className="text-right font-medium tabular-nums">
                {money(o.total_cents)}
                <span className="block text-[12px] font-normal text-muted">{usd(totalUsd)}</span>
              </dd>
            </dl>
          </Section>
        </div>

        <div className="grid content-start gap-6">
          <Section title="Notes">
            <OrderControls key={status} id={o.id} status={status} notes={o.notes ?? ""} />
          </Section>
          <Section title="Payment">
            {paymentLines.filter(Boolean).map((l, i) => (
              <p key={i} className={i === 0 ? "text-[14px]" : "text-[13px] text-muted"}>
                {l}
              </p>
            ))}
            {flags.paymentFailedAt && status === "pending" && (
              <p className="mt-3 text-[13px] text-[#8a1c12]">Marked not paid. Waiting for the customer to pay again.</p>
            )}
            {payment?.resubmitted_at && !flags.paymentFailedAt && (
              <p className="mt-3 text-[13px] text-[#123e6b]">
                Paid again {new Date(payment.resubmitted_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                {Number(payment.attempt) > 1 ? ` · attempt ${payment.attempt}` : ""}
              </p>
            )}
            <p className="mt-3 text-[12px] text-muted">
              Payments are not connected to a provider yet: check the money has arrived, then confirm it under Order progress.
            </p>
          </Section>
          <Section title="Customer">
            <p className="text-[14px]">{address.name || "—"}</p>
            <a href={`mailto:${o.email}`} className="text-[13px] text-muted underline-offset-4 hover:underline">
              {o.email}
            </a>
            <p className="mt-1 text-[12px] text-muted">{o.user_id ? "Has an account" : "Guest checkout"}</p>
            {address.phone && (
              <a href={`tel:${address.phone}`} className="mt-1 block text-[13px] text-muted underline-offset-4 hover:underline">
                {address.phone}
              </a>
            )}
            {address.delivery === "pickup" ? (
              <>
                <h3 className="a-label mt-5">Pickup in store</h3>
                <p className="text-[13px] text-muted">The customer collects the order. No shipping charged.</p>
              </>
            ) : (
              <>
                <h3 className="a-label mt-5">{address.delivery ? "Home delivery to" : "Ship to"}</h3>
                <address className="text-[13px] not-italic leading-relaxed">
                  {[address.name, address.address, [address.postal, address.city].filter(Boolean).join(" "), address.country]
                    .filter(Boolean)
                    .map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                </address>
                {mapUrl && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-[13px] underline underline-offset-4"
                  >
                    Open the pinned location ↗
                  </a>
                )}
              </>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
