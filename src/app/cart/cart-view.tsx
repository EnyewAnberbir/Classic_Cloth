"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { money } from "@/lib/format";
import { cart, useCart } from "@/components/cart/cart-store";
import { useShipping } from "@/components/settings/settings-provider";
import { LineVisual, Qty } from "@/components/cart/cart-drawer";
import { SplitText } from "@/components/motion/split-text";

const EASE = [0.16, 1, 0.3, 1] as const;

export function CartView() {
  const { lines, subtotal, count } = useCart();
  const { costFor, note } = useShipping();
  const shipping = costFor(subtotal);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <SplitText as="h1" text="Your bag" inView={false} className="font-serif text-[clamp(3.5rem,9vw,8rem)] leading-[0.85] tracking-[-0.02em]" />
        <p className="eyebrow text-muted">
          {count} {count === 1 ? "piece" : "pieces"}
        </p>
      </div>

      <div className="mt-4 grid gap-16 lg:grid-cols-[1fr_380px]">
        <ul>
          <AnimatePresence initial={false}>
            {lines.length === 0 && (
              <motion.li key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-24 text-center">
                <p className="font-serif text-4xl">Nothing here yet.</p>
                <Link href="/collections" className="btn btn-outline mt-8">
                  Discover the collection
                </Link>
              </motion.li>
            )}
            {lines.map((l, i) => (
              <motion.li
                key={l.key}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, transition: { duration: 0.4 } }}
                transition={{ duration: 0.7, delay: i * 0.05, ease: EASE }}
                className="flex gap-6 border-b border-line py-8"
              >
                <Link href={`/products/${l.slug}`} className="relative h-44 w-32 shrink-0 bg-mist md:h-56 md:w-44">
                  <LineVisual line={l} sizes="176px" />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link href={`/products/${l.slug}`} className="link font-serif text-2xl md:text-3xl">
                        {l.name}
                      </Link>
                      <p className="mt-2 text-[13px] text-muted">
                        {l.color.name} · {l.size}
                      </p>
                    </div>
                    <p className="text-[15px] tabular-nums">{money(l.priceCents * l.quantity)}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <Qty value={l.quantity} onChange={(q) => cart.setQuantity(l.key, q)} />
                    <button onClick={() => cart.remove(l.key)} className="eyebrow link text-muted hover:text-ink">
                      Remove
                    </button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <aside className="h-fit border-t border-ink pt-6 lg:sticky lg:top-28">
          <p className="eyebrow">Summary</p>
          <dl className="mt-6 space-y-3 text-[14px]">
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
          <Link href={lines.length ? "/checkout" : "/collections"} className="btn btn-solid mt-8 w-full">
            {lines.length ? "Proceed to checkout" : "Keep exploring"}
          </Link>
          <p className="mt-4 text-center text-[12px] text-muted">{note}</p>
        </aside>
      </div>
    </>
  );
}
