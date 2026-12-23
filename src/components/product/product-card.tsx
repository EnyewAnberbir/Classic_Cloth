"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { money } from "@/lib/format";
import { Price } from "./price";
import type { Product } from "@/lib/types";
import { cart } from "@/components/cart/cart-store";
import { ProductVisual, photoFor } from "./product-visual";

export function ProductCard({
  product,
  index = 0,
  sizes = "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw",
  ratio = "aspect-[3/4]",
}: {
  product: Product;
  index?: number;
  sizes?: string;
  /** Tailwind aspect classes for the image frame. */
  ratio?: string;
}) {
  const [color, setColor] = useState(product.colors[0]);
  const next = product.colors[(product.colors.indexOf(color) + 1) % product.colors.length];
  const onSale = product.compareAtCents && product.compareAtCents > product.priceCents;
  const src = photoFor(product, color);
  // On hover, show the next colourway's photo, or the next gallery shot.
  const alt =
    next !== color && next.image ? next.image : product.images.find((i) => i !== src) ?? null;
  const [added, setAdded] = useState<string | null>(null);
  const shot = useRef<HTMLDivElement>(null);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-5% 0px" }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1, delay: (index % 4) * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="group"
    >
      <div className={`relative ${ratio} overflow-hidden bg-mist`}>
        <Link href={`/products/${product.slug}`} data-cursor="View" className="absolute inset-0 z-10" aria-label={product.name} />

        <div ref={shot} className="photo absolute inset-[9%] transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.04]">
          <div className={`absolute inset-0 transition-opacity duration-700 ${alt ? "group-hover:opacity-0" : ""}`}>
            <ProductVisual
              src={src}
              alt={product.name}
              silhouette={product.silhouette}
              pairSilhouette={product.pairSilhouette}
              hex={color.hex}
              pairHex={product.pairSilhouette ? next.hex : undefined}
              idPrefix={`card-${product.slug}-${color.name}`}
              sizes={sizes}
            />
          </div>
          {alt && (
            <div className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100">
              <ProductVisual
                src={alt}
                alt=""
                silhouette={product.silhouette}
                hex={color.hex}
                idPrefix={`card-alt-${product.slug}`}
                sizes={sizes}
              />
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute left-4 top-4 z-20 flex gap-3">
          {product.isNew && <span className="eyebrow">New</span>}
          {onSale && <span className="eyebrow text-muted">Reduced</span>}
        </div>

        {/* Quick add */}
        <div className="absolute inset-x-0 bottom-0 z-20 translate-y-full bg-paper/95 backdrop-blur transition-transform duration-700 ease-out-expo group-focus-within:translate-y-0 group-hover:translate-y-0">
          <p className="eyebrow px-4 pt-3 text-muted">{added ? `Added · ${added}` : "Quick add"}</p>
          <div className="flex flex-wrap px-2 pb-2 pt-1">
            {product.sizes.slice(0, 6).map((s) => (
              <button
                key={s}
                onClick={() => {
                  cart.add(
                    {
                      productId: product.id,
                      slug: product.slug,
                      name: product.name,
                      priceCents: product.priceCents,
                      color,
                      size: s,
                      silhouette: product.silhouette,
                      pairSilhouette: product.pairSilhouette,
                      image: src ?? undefined,
                    },
                    1,
                    shot.current,
                  );
                  setAdded(s);
                  setTimeout(() => setAdded(null), 1600);
                }}
                className="min-w-10 flex-1 py-2 text-[12px] transition-colors hover:bg-ink hover:text-paper"
                aria-label={`Quick add size ${s}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-[14px]">
            <Link href={`/products/${product.slug}`} className="link">
              {product.name}
            </Link>
          </h3>
          <div className="mt-2.5 flex items-center gap-2">
            {product.colors.map((c) => (
              <button
                key={c.name}
                onClick={() => setColor(c)}
                aria-label={`Show in ${c.name}`}
                aria-pressed={c.name === color.name}
                className={`h-2.5 w-2.5 rounded-full ring-offset-2 transition-shadow ${
                  c.name === color.name ? "ring-1 ring-ink" : "ring-1 ring-line"
                }`}
                style={{ background: c.hex }}
              />
            ))}
            {product.colors.length > 1 && <span className="text-[11px] text-muted">{color.name}</span>}
          </div>
        </div>
        <div className="shrink-0 text-right text-[14px] tabular-nums">
          <p>
            <Price stacked santim={product.priceCents} />
          </p>
          {onSale && <p className="text-[12px] text-muted line-through">{money(product.compareAtCents!)}</p>}
        </div>
      </div>
    </motion.article>
  );
}
