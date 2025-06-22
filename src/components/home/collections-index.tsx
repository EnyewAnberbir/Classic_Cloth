"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useState } from "react";
import type { Category, Silhouette } from "@/lib/types";
import { GarmentArt } from "@/components/product/garment-art";

const EASE = [0.16, 1, 0.3, 1] as const;

const previews: Record<string, { photo?: string; s?: Silhouette; p?: Silhouette; c?: string; c2?: string }> = {
  men: { photo: "/showroom/taupe/full-outfit.png" },
  women: { s: "dress", c: "#c9a7ff" },
  couple: { s: "hoodie", p: "hoodie", c: "#16161a", c2: "#ece4d6" },
};

/** Collections as an index: large rows, with a preview that follows the pointer. */
export function CollectionsIndex({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const [hover, setHover] = useState<string | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 140, damping: 22, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 140, damping: 22, mass: 0.5 });

  return (
    <section
      className="relative mx-auto max-w-[1680px] px-5 md:px-10"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left);
        y.set(e.clientY - r.top);
      }}
    >
      <div className="mb-10 flex items-end justify-between">
        <p className="eyebrow text-muted">Collections</p>
        <Link href="/collections" className="eyebrow link">
          View everything →
        </Link>
      </div>

      <ul className="border-t border-ink" onPointerLeave={() => setHover(null)}>
        {categories.map((c, i) => (
          <motion.li
            key={c.slug}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 1, delay: i * 0.1, ease: EASE }}
            className="border-b border-line"
          >
            <Link
              href={`/collections/${c.slug}`}
              onPointerEnter={() => setHover(c.slug)}
              onFocus={() => setHover(c.slug)}
              onBlur={() => setHover(null)}
              data-cursor="Enter"
              className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-6 py-8 md:gap-12 md:py-10"
            >
              <span className="eyebrow text-muted">0{i + 1}</span>
              <span className="font-serif text-[clamp(3.5rem,10vw,9.5rem)] leading-[0.85] tracking-[-0.03em] transition-[transform,opacity] duration-700 ease-out-expo group-hover:translate-x-4 md:group-hover:translate-x-8">
                {c.name}
                <span className="ml-4 hidden align-middle font-serif text-2xl italic text-muted opacity-0 transition-opacity duration-700 group-hover:opacity-100 md:inline">
                  {c.tagline}
                </span>
              </span>
              <span className="eyebrow text-right text-muted">
                {counts[c.slug] ?? 0} pieces <span className="ml-2 inline-block transition-transform duration-500 group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>

      {/* Pointer preview, fine pointers only */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-10 hidden [@media(hover:hover)_and_(pointer:fine)]:block"
        style={{ x: sx, y: sy }}
      >
        <AnimatePresence>
          {hover && (
            <motion.div
              key={hover}
              className="relative -ml-[8.5rem] -mt-[11rem] h-[22rem] w-[17rem] overflow-hidden bg-mist"
              initial={{ opacity: 0, scale: 0.9, clipPath: "inset(100% 0 0 0)" }}
              animate={{ opacity: 1, scale: 1, clipPath: "inset(0% 0 0 0)" }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.7, ease: EASE }}
            >
              <Preview slug={hover} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function Preview({ slug }: { slug: string }) {
  const p = previews[slug] ?? previews.men;
  if (p.photo) {
    return <Image src={p.photo} alt="" fill sizes="272px" className="photo object-contain object-bottom pt-4" />;
  }
  return (
    <div className="absolute inset-8">
      <GarmentArt idPrefix={`index-${slug}`} silhouette={p.s!} pairSilhouette={p.p} color={p.c!} pairColor={p.c2} className="h-full w-full" />
    </div>
  );
}
