"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { money, usd } from "@/lib/format";
import { lineUsdCents, usdCents } from "@/lib/pricing";
import { Price } from "@/components/product/price";
import { cart, useCart } from "@/components/cart/cart-store";
import { useShipping } from "@/components/settings/settings-provider";
import { LineVisual } from "@/components/cart/cart-drawer";
import { SupportPopup } from "@/components/support/support";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { placeOrder } from "./actions";
import { DeliveryStep, initialDelivery, validateDelivery, type Account, type DeliveryState } from "./delivery-step";
import { OrderProgress, type ProgressState } from "./order-progress";
import { PaymentStep, initialPayment, paymentSummary, validatePayment, METHOD_LABEL } from "./payment-step";

const steps = ["Delivery", "Payment"] as const;
const EASE = [0.16, 1, 0.3, 1] as const;

/** The signed-in customer, read in the browser: contact details come from the account. */
function useAccount() {
  const [account, setAccount] = useState<Account | undefined>(isSupabaseConfigured ? undefined : null);
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let live = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user?.email) return live && setAccount(null);
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      if (live) setAccount({ email: user.email, name: profile?.full_name || (user.user_metadata?.full_name as string) || "" });
    })();
    return () => {
      live = false;
    };
  }, []);
  return account;
}

export function CheckoutForm() {
  const { lines, subtotal, subtotalUsd } = useCart();
  const router = useRouter();
  const account = useAccount();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [contact, setContact] = useState({ email: "", name: "" });
  const [delivery, setDelivery] = useState<DeliveryState>(initialDelivery);
  const [payment, setPayment] = useState(initialPayment);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [placed, setPlaced] = useState<{ orderNumber: string; demo: boolean } | null>(null);

  const { costFor } = useShipping();
  const deliveryCost = costFor(subtotal);
  const pickup = delivery.mode === "pickup";
  // Collected in store: nothing to ship. The database applies the same rule.
  const shipping = pickup ? 0 : deliveryCost;
  const total = subtotal + shipping;
  // Sum of what each line shows in USD, plus shipping converted.
  const shippingUsd = usdCents(shipping);
  const totalUsd = subtotalUsd + shippingUsd;

  const place = () => {
    setProgress({ status: "working" });
    // Have the confirmation ready, so leaving the overlay is instant. No waiting beyond
    // the order itself: the stages run quickly and complete the moment it exists.
    router.prefetch("/checkout/success");
    placeOrder({
      ...contact,
      delivery,
      payment: paymentSummary(payment),
      items: lines.map((l) => ({ slug: l.slug, color: l.color.name, size: l.size, quantity: l.quantity })),
    })
      .catch(() => ({ ok: false as const, error: "We could not reach the store." }))
      .then((res) => {
        if (!res.ok) return setProgress({ status: "error", message: res.error });
        setPlaced({ orderNumber: res.orderNumber, demo: res.demo });
        setProgress({ status: "done" });
      });
  };

  const finished = useCallback(() => {
    if (!placed) return;
    router.push(`/checkout/success?order=${encodeURIComponent(placed.orderNumber)}${placed.demo ? "&demo=1" : ""}`);
    cart.clear();
  }, [placed, router]);

  function next(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (step === 0) {
      const invalid = validateDelivery(delivery, account ?? null, contact);
      if (invalid) return setError(invalid);
      return setStep(1);
    }
    const invalid = validatePayment(payment);
    if (invalid) return setError(invalid);
    place();
  }

  const overlay = (
    <AnimatePresence>
      {progress && (
        <OrderProgress
          state={progress}
          methodLabel={METHOD_LABEL[payment.method]}
          pickup={pickup}
          onFinished={finished}
          onRetry={() => setProgress(null)}
        />
      )}
    </AnimatePresence>
  );

  if (lines.length === 0 && !progress) {
    return (
      <div className="border-y border-line py-32 text-center">
        <p className="font-serif text-5xl">Nothing to check out yet.</p>
        <Link href="/collections" className="btn btn-solid mt-10">
          Discover the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-16 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-20 xl:gap-24">
      <form onSubmit={next} className="min-w-0 max-w-2xl" noValidate>
        <h1 className="font-serif text-[clamp(3.5rem,8vw,7rem)] leading-[0.85] tracking-[-0.02em]">Checkout</h1>
        <ol className="mt-12 grid grid-cols-2 gap-3">
          {steps.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                className={`eyebrow w-full text-left ${i <= step ? "text-ink" : "text-muted"} ${i < step ? "cursor-pointer" : "cursor-default"}`}
                aria-current={i === step ? "step" : undefined}
              >
                0{i + 1} — {s}
                <span className="mt-3 block h-px bg-line">
                  <motion.span
                    className="block h-px origin-left bg-ink"
                    initial={false}
                    animate={{ scaleX: i <= step ? 1 : 0 }}
                    transition={{ duration: 0.8, ease: EASE }}
                  />
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="relative mt-12 min-h-72">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="grid gap-6"
            >
              {step === 0 && (
                <DeliveryStep
                  value={delivery}
                  onChange={(patch) => {
                    setDelivery((d) => ({ ...d, ...patch }));
                    setError(null);
                  }}
                  account={account}
                  contact={contact}
                  onContact={(c) => {
                    setContact(c);
                    setError(null);
                  }}
                  shippingFor={deliveryCost}
                />
              )}
              {step === 1 && (
                <>
                  <DeliverySummary delivery={delivery} onEdit={() => setStep(0)} />
                  <PaymentStep
                    value={payment}
                    onChange={(p) => {
                      setPayment(p);
                      setError(null);
                    }}
                    total={total}
                    totalUsd={totalUsd}
                  />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 border-l border-ink pl-4 text-[14px]" role="alert">
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button disabled={!!progress} className="btn btn-solid mt-10 w-full">
          {step === 0
            ? "Continue to payment"
            : payment.method === "card"
              ? `Checkout · Pay ${usd(totalUsd)}`
              : `Checkout · Pay ${money(total)} with ${METHOD_LABEL[payment.method]}`}
        </button>
      </form>

      <aside className="h-fit border-t border-ink pt-6 lg:sticky lg:top-28">
        <p className="eyebrow">Your order</p>
        <ul className="mt-6 divide-y divide-line">
          {lines.map((l) => (
            <li key={l.key} className="flex gap-4 py-4">
              <div className="relative h-20 w-16 shrink-0 bg-mist">
                <LineVisual line={l} sizes="64px" />
              </div>
              <div className="flex min-w-0 flex-1 justify-between gap-3 text-[13px]">
                <span className="min-w-0">
                  {l.name} <span className="text-muted">× {l.quantity}</span>
                  <span className="mt-1 block text-[12px] text-muted">
                    {l.color.name} · {l.size}
                  </span>
                </span>
                <Price stacked santim={l.priceCents * l.quantity} usdAmount={lineUsdCents(l.priceCents, l.quantity)} />
              </div>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-3 border-t border-line pt-5 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>
              <Price santim={subtotal} usdAmount={subtotalUsd} />
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{pickup ? "Pickup in store" : "Delivery"}</dt>
            <dd>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={shipping}
                  className="inline-block"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  {shipping ? <Price santim={shipping} usdAmount={shippingUsd} /> : "Complimentary"}
                </motion.span>
              </AnimatePresence>
            </dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="eyebrow">Total</dt>
            <dd>
              <Price stacked santim={total} usdAmount={totalUsd} className="font-serif text-3xl" usdClassName="font-sans text-[13px] tracking-normal" />
            </dd>
          </div>
        </dl>
      </aside>

      {overlay}
      {!progress && <SupportPopup />}
    </div>
  );
}

/** A one-line reminder of where the order goes, on the payment step. */
function DeliverySummary({ delivery, onEdit }: { delivery: DeliveryState; onEdit: () => void }) {
  const where =
    delivery.mode === "pickup"
      ? "Pickup in store"
      : [delivery.details, delivery.area, delivery.city].filter((s) => s.trim()).join(", ");
  return (
    <div className="flex items-center gap-4 border border-line px-5 py-4 text-[13px]">
      <span className="eyebrow shrink-0 text-muted">{delivery.mode === "pickup" ? "Collect" : "Deliver to"}</span>
      <span className="min-w-0 flex-1 truncate">{where}</span>
      <button type="button" onClick={onEdit} className="eyebrow link shrink-0">
        Change
      </button>
    </div>
  );
}
