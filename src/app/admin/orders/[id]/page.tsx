import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";
import { Badge, PageHeader, Section } from "../../_components/ui";
import { OrderControls } from "../order-controls";
import type { OrderStatus } from "../statuses";

export const metadata: Metadata = { title: "Order" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data: o } = await supabase
    .from("orders")
    .select("*, order_items(id, product_id, name, color, size, unit_price_cents, quantity, products(slug))")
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
  const items = (o.order_items ?? []) as {
    id: string;
    product_id: string | null;
    name: string;
    color: string;
    size: string;
    unit_price_cents: number;
    quantity: number;
  }[];

  return (
    <>
      <PageHeader eyebrow={new Date(o.created_at).toLocaleString()} title={`Order № ${o.number}`} back={{ href: "/admin/orders", label: "Orders" }}>
        <Badge tone={o.status}>{o.status}</Badge>
      </PageHeader>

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
                      {i.product_id ? (
                        <Link href={`/admin/products/${i.product_id}`} className="hover:underline">
                          {i.name}
                        </Link>
                      ) : (
                        i.name
                      )}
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
              <dd className="text-right font-medium tabular-nums">{money(o.total_cents)}</dd>
            </dl>
          </Section>
        </div>

        <div className="grid content-start gap-6">
          <Section title="Fulfilment">
            <OrderControls id={o.id} status={o.status as OrderStatus} notes={o.notes ?? ""} />
          </Section>
          <Section title="Payment">
            {paymentLines.filter(Boolean).map((l, i) => (
              <p key={i} className={i === 0 ? "text-[14px]" : "text-[13px] text-muted"}>
                {l}
              </p>
            ))}
            <p className="mt-3 text-[12px] text-muted">
              Payments are not connected yet: confirm the money has arrived, then set the status to “paid”.
            </p>
          </Section>
          <Section title="Customer">
            <p className="text-[14px]">{address.name || "—"}</p>
            <a href={`mailto:${o.email}`} className="text-[13px] text-muted underline-offset-4 hover:underline">
              {o.email}
            </a>
            <p className="mt-1 text-[12px] text-muted">{o.user_id ? "Has an account" : "Guest checkout"}</p>
            <h3 className="a-label mt-5">Ship to</h3>
            <address className="text-[13px] not-italic leading-relaxed">
              {[address.name, address.address, [address.postal, address.city].filter(Boolean).join(" "), address.country]
                .filter(Boolean)
                .map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
            </address>
          </Section>
        </div>
      </div>
    </>
  );
}
