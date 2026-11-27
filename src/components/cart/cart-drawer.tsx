"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { dualMoney } from "@/lib/format";
import { lineUsdCents } from "@/lib/pricing";
import { Price } from "@/components/product/price";
import type { CartLine } from "@/lib/types";
import { ProductVisual } from "@/components/product/product-visual";
import { useShipping } from "@/components/settings/settings-provider";
import { cart, useCart } from "./cart-store";

const EASE = [0.16, 1, 0.3, 1] as const;

export function CartDrawer() {
  const { lines, open, subtotal, subtotalUsd, count } = useCart();
  const { freeOver } = useShipping();
  const toFree = Math.max(0, freeOver - subtotal);
  const progress = freeOver > 0 ? Math.min(1, subtotal / freeOver) : 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-ink/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            onClick={() => cart.close()}
          />
          <motion.aside
            role="dialog"
            aria-label="Shopping bag"
            className="fixed inset-y-0 right-0 z-[81] flex w-[min(480px,100vw)] flex-col bg-paper"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
            data-lenis-prevent
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5 md:px-8">
              <p className="font-serif text-3xl">
                Bag <span className="text-muted">({count})</span>
              </p>
              <button onClick={() => cart.close()} className="eyebrow link" aria-label="Close bag">
                Close
              </button>
            </div>

            <div className="px-6 pt-5 md:px-8">
              <p className="text-[13px] text-muted">
                {toFree > 0 ? (
                  <>
                    <span className="text-ink">{dualMoney(toFree)}</span> from complimentary shipping
                  </>
                ) : (
                  "Complimentary shipping on this order"
                )}
              </p>
              <div className="mt-3 h-px bg-line">
                <motion.div
                  className="h-px origin-left bg-ink"
                  initial={false}
                  animate={{ scaleX: progress }}
                  transition={{ duration: 0.9, ease: EASE }}
                />
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto px-6 py-4 md:px-8">
              <AnimatePresence initial={false}>
                {lines.length === 0 && (
                  <motion.li key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-20 text-center">
                    <p className="font-serif text-3xl">Your bag is empty.</p>
                    <Link href="/collections" onClick={() => cart.close()} className="btn btn-outline mt-8">
                      Discover the collection
                    </Link>
                  </motion.li>
                )}
                {lines.map((line, i) => (
                  <motion.li
                    key={line.key}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.6, delay: i * 0.04, ease: EASE }}
                    className="flex gap-5 border-b border-line py-5"
                  >
                    <Link
                      href={`/products/${line.slug}`}
                      onClick={() => cart.close()}
                      className="relative h-32 w-24 shrink-0 bg-mist"
                    >
                      <LineVisual line={line} sizes="96px" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between gap-3">
                        <Link href={`/products/${line.slug}`} onClick={() => cart.close()} className="link text-[14px] leading-snug">
                          {line.name}
                        </Link>
                        <p className="text-right text-[14px]">
                          <Price stacked santim={line.priceCents * line.quantity} usdAmount={lineUsdCents(line.priceCents, line.quantity)} />
                        </p>
                      </div>
                      <p className="mt-1 text-[12px] text-muted">
                        {line.color.name} · {line.size}
                      </p>
                      <div className="mt-auto flex items-center justify-between">
                        <Qty value={line.quantity} onChange={(q) => cart.setQuantity(line.key, q)} />
                        <button onClick={() => cart.remove(line.key)} className="eyebrow link text-muted hover:text-ink">
                          Remove
                        </button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            {lines.length > 0 && (
              <div className="border-t border-line px-6 py-6 md:px-8">
                <div className="mb-5 flex items-baseline justify-between">
                  <span className="eyebrow">Subtotal</span>
                  <Price stacked santim={subtotal} usdAmount={subtotalUsd} className="font-serif text-2xl" usdClassName="font-sans text-[13px] tracking-normal" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/cart" onClick={() => cart.close()} className="btn btn-outline px-4">
                    View bag
                  </Link>
                  <Link href="/checkout" onClick={() => cart.close()} className="btn btn-solid px-4">
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/** A bag line's picture: the colourway photo when there is one, drawn art otherwise. */
export function LineVisual({ line, sizes }: { line: CartLine; sizes: string }) {
  return (
    <ProductVisual
      src={line.image}
      alt={line.name}
      silhouette={line.silhouette}
      pairSilhouette={line.pairSilhouette}
      hex={line.color.hex}
      idPrefix={`line-${line.key}`}
      sizes={sizes}
      className="p-2"
    />
  );
}

export function Qty({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center border border-line text-[13px]">
      <button className="h-9 w-9 transition-colors hover:bg-mist" onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        −
      </button>
      <span className="relative w-7 overflow-hidden text-center tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            className="inline-block"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <button className="h-9 w-9 transition-colors hover:bg-mist" onClick={() => onChange(value + 1)} aria-label="Increase quantity">
        +
      </button>
    </div>
  );
}
