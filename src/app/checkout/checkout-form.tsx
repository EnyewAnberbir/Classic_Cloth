"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";
import { money } from "@/lib/format";
import { cart, useCart } from "@/components/cart/cart-store";
import { useShipping } from "@/components/settings/settings-provider";
import { LineVisual } from "@/components/cart/cart-drawer";
import { placeOrder } from "./actions";
import { PaymentStep, initialPayment, paymentSummary, validatePayment, METHOD_LABEL } from "./payment-step";

const steps = ["Contact", "Shipping", "Payment"] as const;
const EASE = [0.16, 1, 0.3, 1] as const;

export function CheckoutForm() {
  const { lines, subtotal } = useCart();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [form, setForm] = useState({ email: "", name: "", address: "", city: "", postal: "", country: "United States" });
  const shipping = useShipping().costFor(subtotal);
  const [payment, setPayment] = useState(initialPayment);

  const field = (key: keyof typeof form, label: string, type = "text") => (
    <label className="field">
      <input
        type={type}
        required
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        placeholder=" "
        autoComplete={{ email: "email", name: "name", address: "street-address", city: "address-level2", postal: "postal-code", country: "country-name" }[key]}
      />
      <span>{label}</span>
    </label>
  );

  function next(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (step < steps.length - 1) return setStep(step + 1);
    const invalid = validatePayment(payment);
    if (invalid) return setError(invalid);
    start(async () => {
      const res = await placeOrder({
        ...form,
        payment: paymentSummary(payment),
        items: lines.map((l) => ({ slug: l.slug, color: l.color.name, size: l.size, quantity: l.quantity })),
      });
      if (!res.ok) return setError(res.error);
      cart.clear();
      router.push(`/checkout/success?order=${encodeURIComponent(res.orderNumber)}${res.demo ? "&demo=1" : ""}`);
    });
  }

  if (lines.length === 0) {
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
    <div className="grid gap-16 lg:grid-cols-[1fr_420px] lg:gap-24">
      <form onSubmit={next} className="max-w-2xl">
        <h1 className="font-serif text-[clamp(3.5rem,8vw,7rem)] leading-[0.85] tracking-[-0.02em]">Checkout</h1>
        <ol className="mt-12 grid grid-cols-3 gap-3">
          {steps.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                className={`eyebrow w-full text-left ${i <= step ? "text-ink" : "text-muted"}`}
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
                <>
                  {field("email", "Email", "email")}
                  {field("name", "Full name")}
                  <p className="text-[13px] text-muted">
                    Have an account?{" "}
                    <Link href="/account/login" className="link text-ink">
                      Sign in
                    </Link>{" "}
                    to follow this order.
                  </p>
                </>
              )}
              {step === 1 && (
                <>
                  {field("address", "Street address")}
                  <div className="grid grid-cols-2 gap-6">
                    {field("city", "City")}
                    {field("postal", "Postal code")}
                  </div>
                  {field("country", "Country")}
                </>
              )}
              {step === 2 && (
                <PaymentStep
                  value={payment}
                  onChange={(p) => {
                    setPayment(p);
                    setError(null);
                  }}
                  total={subtotal + shipping}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 border-l border-ink pl-4 text-[14px]" role="alert">
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button disabled={pending} className="btn btn-solid mt-10 w-full">
          {pending
            ? "Placing order…"
            : step < steps.length - 1
              ? `Continue to ${steps[step + 1].toLowerCase()}`
              : payment.method === "card"
                ? `Pay ${money(subtotal + shipping)}`
                : `Pay ${money(subtotal + shipping)} with ${METHOD_LABEL[payment.method]}`}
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
              <div className="flex flex-1 justify-between gap-3 text-[13px]">
                <span>
                  {l.name} <span className="text-muted">× {l.quantity}</span>
                  <span className="mt-1 block text-[12px] text-muted">
                    {l.color.name} · {l.size}
                  </span>
                </span>
                <span className="tabular-nums">{money(l.priceCents * l.quantity)}</span>
              </div>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-3 border-t border-line pt-5 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{money(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd>{shipping ? money(shipping) : "Complimentary"}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="eyebrow">Total</dt>
            <dd className="font-serif text-3xl tabular-nums">{money(subtotal + shipping)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
