"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";
import { Price } from "@/components/product/price";
import { SupportPopup } from "@/components/support/support";
import { money, usd } from "@/lib/format";
import { lineUsdCents, usdCents } from "@/lib/pricing";
import { retryPayment } from "../../actions";
import { OrderProgress, type ProgressState } from "../../order-progress";
import { METHOD_LABEL, PaymentStep, initialPayment, paymentSummary, validatePayment, type PaymentMethod, type PaymentState } from "../../payment-step";

const EASE = [0.16, 1, 0.3, 1] as const;
const METHODS: PaymentMethod[] = ["card", "telebirr", "cbe"];
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });

export type PayAgainOrder = {
  id: string;
  number: number;
  subtotal: number;
  shipping: number;
  total: number;
  totalUsd: number;
  pickup: boolean;
  /** The method whose payment did not arrive. */
  lastMethod: string | null;
  failedAt: string;
  items: { id: string; name: string; color: string; size: string; quantity: number; unit: number; image: string | null }[];
};

/** The payment step of checkout again, for an order the store could not find the money for. */
export function PayAgain({ order }: { order: PayAgainOrder }) {
  const router = useRouter();
  const last = METHODS.find((m) => m === order.lastMethod);
  const [payment, setPayment] = useState<PaymentState>(() => ({ ...initialPayment, method: last ?? initialPayment.method }));
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const invalid = validatePayment(payment);
    if (invalid) return setError(invalid);
    setProgress({ status: "working" });
    router.prefetch("/account/orders");
    retryPayment(order.id, paymentSummary(payment))
      .catch(() => ({ ok: false as const, error: "We could not reach the store." }))
      .then((res) => setProgress(res.ok ? { status: "done" } : { status: "error", message: res.error }));
  }

  const finished = useCallback(() => router.push("/account/orders"), [router]);

  const shippingUsd = usdCents(order.shipping);
  const subtotalUsd = order.totalUsd - shippingUsd;

  return (
    <div className="grid gap-16 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-20 xl:gap-24">
      <form onSubmit={submit} className="min-w-0 max-w-2xl" noValidate>
        <Link href="/account/orders" className="eyebrow link text-muted">
          ← My orders
        </Link>
        <h1 className="mt-4 font-serif text-[clamp(3.5rem,8vw,7rem)] leading-[0.85] tracking-[-0.02em]">Pay again</h1>

        <motion.div
          className="mt-10 flex gap-4 border border-[#b42318]/30 bg-[#b42318]/[0.04] p-5 text-[13px] leading-relaxed"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#b42318] font-serif text-[15px] text-paper" aria-hidden>
            !
          </span>
          <p>
            <span className="block font-medium text-[#b42318]">
              Order № {order.number}: payment not received · {dayFmt.format(new Date(order.failedAt))}
            </span>
            <span className="text-muted">
              The store could not find {last ? `your ${METHOD_LABEL[last]} payment` : "your payment"}. Choose how to pay below: we check it and prepare your order as soon
              as the money arrives.
            </span>
          </p>
        </motion.div>

        <div className="mt-10 grid gap-6">
          <PaymentStep
            value={payment}
            onChange={(p) => {
              setPayment(p);
              setError(null);
            }}
            total={order.total}
            totalUsd={order.totalUsd}
          />
        </div>

        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 border-l border-ink pl-4 text-[14px]" role="alert">
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button disabled={!!progress} className="btn btn-solid mt-10 w-full">
          {payment.method === "card" ? `Pay ${usd(order.totalUsd)}` : `Pay ${money(order.total)} with ${METHOD_LABEL[payment.method]}`}
        </button>
      </form>

      <aside className="h-fit border-t border-ink pt-6 lg:sticky lg:top-28">
        <p className="eyebrow">Order № {order.number}</p>
        <ul className="mt-6 divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-4 py-4">
              <div className="relative h-20 w-16 shrink-0 bg-mist">
                {i.image && <Image src={i.image} alt={i.name} fill sizes="64px" className="photo object-contain" />}
              </div>
              <div className="flex min-w-0 flex-1 justify-between gap-3 text-[13px]">
                <span className="min-w-0">
                  {i.name} <span className="text-muted">× {i.quantity}</span>
                  <span className="mt-1 block text-[12px] text-muted">
                    {i.color} · {i.size}
                  </span>
                </span>
                <Price stacked santim={i.unit * i.quantity} usdAmount={lineUsdCents(i.unit, i.quantity)} />
              </div>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-3 border-t border-line pt-5 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>
              <Price santim={order.subtotal} usdAmount={subtotalUsd} />
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{order.pickup ? "Pickup in store" : "Delivery"}</dt>
            <dd>{order.shipping ? <Price santim={order.shipping} usdAmount={shippingUsd} /> : "Complimentary"}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="eyebrow">Total</dt>
            <dd>
              <Price stacked santim={order.total} usdAmount={order.totalUsd} className="font-serif text-3xl" usdClassName="font-sans text-[13px] tracking-normal" />
            </dd>
          </div>
        </dl>
      </aside>

      <AnimatePresence>
        {progress && (
          <OrderProgress
            state={progress}
            methodLabel={METHOD_LABEL[payment.method]}
            pickup={order.pickup}
            onFinished={finished}
            onRetry={() => setProgress(null)}
            copy={{
              label: "Paying again",
              stages: ["Securing your payment", `Confirming with ${METHOD_LABEL[payment.method]}`, "Sending it to the store"],
              working: "Your payment is on its way",
              failed: "Not sent",
              done: "Payment sent.",
              retry: "Back to payment",
            }}
          />
        )}
      </AnimatePresence>
      {!progress && <SupportPopup />}
    </div>
  );
}
