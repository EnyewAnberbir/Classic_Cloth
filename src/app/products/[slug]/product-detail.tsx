"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { dualMoney, money } from "@/lib/format";
import { lineUsdCents } from "@/lib/pricing";
import { Price } from "@/components/product/price";
import type { Product } from "@/lib/types";
import { cart } from "@/components/cart/cart-store";
import { useSettings } from "@/components/settings/settings-provider";
import { Qty } from "@/components/cart/cart-drawer";
import { ProductVisual, photoFor } from "@/components/product/product-visual";

const EASE = [0.16, 1, 0.3, 1] as const;

export function ProductDetail({ product }: { product: Product }) {
  const { shipping } = useSettings();
  const [color, setColor] = useState(product.colors[0]);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "added" | "need-size">("idle");
  const pairColor = product.colors[(product.colors.indexOf(color) + 1) % product.colors.length];
  const onSale = product.compareAtCents && product.compareAtCents > product.priceCents;

  // The chosen colourway leads, followed by any other photography.
  const lead = photoFor(product, color);
  const gallery = lead ? [lead, ...product.images.filter((i) => i !== lead && !product.colors.some((c) => c.image === i))] : [];
  const [shot, setShot] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const main = gallery[shot] ?? lead;

  function add() {
    if (!size) {
      setState("need-size");
      setTimeout(() => setState("idle"), 1200);
      return;
    }
    cart.add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        color,
        size,
        silhouette: product.silhouette,
        pairSilhouette: product.pairSilhouette,
        image: lead ?? undefined,
      },
      qty,
      stage.current,
    );
    setState("added");
    setTimeout(() => setState("idle"), 1800);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-20">
      {/* Gallery */}
      <div>
        <div ref={stage} className="relative aspect-[4/5] overflow-hidden bg-mist">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`${color.name}-${main}`}
              className="photo absolute inset-[8%]"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <ProductVisual
                src={main}
                alt={`${product.name} in ${color.name}`}
                silhouette={product.silhouette}
                pairSilhouette={product.pairSilhouette}
                hex={color.hex}
                pairHex={product.pairSilhouette ? pairColor.hex : undefined}
                idPrefix={`pdp-${product.slug}-${color.name}`}
                sizes="(max-width: 1024px) 100vw, 58vw"
                preload
              />
            </motion.div>
          </AnimatePresence>
          <span className="eyebrow absolute bottom-5 left-5 text-muted">{color.name}</span>
        </div>

        {/* Other colourways and shots */}
        {(product.colors.length > 1 || gallery.length > 1) && (
          <div className="mt-3 grid grid-cols-4 gap-3 md:grid-cols-6">
            {gallery.length > 1
              ? gallery.map((g, i) => (
                  <Thumb key={g} active={i === shot} onClick={() => setShot(i)} label={`View image ${i + 1}`}>
                    <Image src={g} alt="" fill sizes="120px" className="photo object-contain p-2" />
                  </Thumb>
                ))
              : product.colors.map((c) => (
                  <Thumb key={c.name} active={c.name === color.name} onClick={() => setColor(c)} label={`View ${c.name}`}>
                    <ProductVisual
                      src={c.image}
                      alt=""
                      silhouette={product.silhouette}
                      pairSilhouette={product.pairSilhouette}
                      hex={c.hex}
                      idPrefix={`thumb-${product.slug}-${c.name}`}
                      sizes="120px"
                      className="p-2"
                    />
                  </Thumb>
                ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE }}>
          <nav className="eyebrow flex gap-2 text-muted" aria-label="Breadcrumb">
            <Link href="/collections" className="link hover:text-ink">Collection</Link>
            <span>/</span>
            <Link href={`/collections/${product.category}`} className="link hover:text-ink">{product.category}</Link>
          </nav>
          <div className="mt-6 flex gap-3">
            {product.isNew && <span className="eyebrow">New season</span>}
            {onSale && <span className="eyebrow text-muted">Reduced · {money(product.compareAtCents! - product.priceCents)} off</span>}
          </div>
          <h1 className="mt-3 font-serif text-[clamp(2.8rem,5vw,4.8rem)] leading-[0.92] tracking-[-0.02em]">{product.name}</h1>
          <div className="mt-5 flex items-baseline gap-3 text-lg tabular-nums">
            <p>
              <Price santim={product.priceCents} usdClassName="text-[14px]" />
            </p>
            {onSale && <p className="text-muted line-through">{money(product.compareAtCents!)}</p>}
            {product.pairSilhouette && <p className="text-[13px] text-muted">for the pair</p>}
          </div>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted">{product.description}</p>
        </motion.div>

        <div className="mt-10 border-t border-line pt-6">
          <p className="eyebrow">
            Colour <span className="ml-2 normal-case tracking-normal text-muted">{color.name}</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {product.colors.map((c) => (
              <button
                key={c.name}
                onClick={() => {
                  setColor(c);
                  setShot(0);
                }}
                className={`relative grid h-10 w-10 place-items-center transition-shadow ${c.name === color.name ? "ring-1 ring-ink" : "ring-1 ring-line hover:ring-ink/40"}`}
                aria-label={c.name}
                aria-pressed={c.name === color.name}
              >
                <span className="h-6 w-6 rounded-full" style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        </div>

        <motion.div
          className="mt-8"
          animate={state === "need-size" ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">
              Size{" "}
              <span className="ml-2 normal-case tracking-normal text-muted">
                {state === "need-size" ? "Please choose a size" : size ?? "Select"}
              </span>
            </p>
            <span className="eyebrow text-muted">Size guide</span>
          </div>
          <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5">
            {product.sizes.map((s) => (
              <button
                key={s}
                onClick={() => setSize(s)}
                aria-pressed={size === s}
                className={`border py-3 text-[13px] transition-colors duration-300 ${size === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </motion.div>

        <div className="mt-8 flex gap-2">
          <Qty value={qty} onChange={(v) => setQty(Math.max(1, Math.min(20, v)))} />
          <button onClick={add} className="btn btn-solid flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={state === "added" ? "added" : "idle"}
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -14, opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                {state === "added" ? "Added to bag" : `Add to bag · ${dualMoney(product.priceCents * qty, lineUsdCents(product.priceCents, qty))}`}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
        <p className="mt-4 text-[12px] text-muted">{shipping.note}</p>

        <div className="mt-10 border-t border-line">
          <Accordion title="Details" defaultOpen>
            <ul className="space-y-1.5">
              {product.tags.map((t) => (
                <li key={t} className="capitalize">— {t}</li>
              ))}
              <li>— {product.pairSilhouette ? "Sold as a set of two" : "Single piece"}</li>
            </ul>
          </Accordion>
          <Accordion title="Composition and care">
            <p>{product.materials}. Dry clean or hand wash cold. Dry flat.</p>
          </Accordion>
          <Accordion title="Shipping and returns">
            <p>{shipping.returns_text}</p>
          </Accordion>
        </div>
      </div>
    </div>
  );
}

function Thumb({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`relative aspect-square bg-mist transition-opacity duration-300 ${active ? "ring-1 ring-ink" : "opacity-60 hover:opacity-100"}`}
    >
      {children}
    </button>
  );
}

function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-5 text-left" aria-expanded={open}>
        <span className="eyebrow">{title}</span>
        <motion.span animate={{ rotate: open ? 45 : 0 }} className="text-lg leading-none" aria-hidden>
          +
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="pb-6 text-[14px] leading-relaxed text-muted">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
