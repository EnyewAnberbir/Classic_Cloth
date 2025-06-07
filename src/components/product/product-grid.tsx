"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";

type Sort = "featured" | "new" | "price-asc" | "price-desc";

const sorts: { id: Sort; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "new", label: "New" },
  { id: "price-asc", label: "Price, low" },
  { id: "price-desc", label: "Price, high" },
];

const typeLabel: Record<string, string> = {
  all: "All",
  knit: "Knitwear",
  shirt: "Shirts",
  pants: "Trousers",
  tee: "Tees",
  hoodie: "Hoodies",
  jacket: "Jackets",
  coat: "Coats",
  dress: "Dresses",
  skirt: "Skirts",
  tie: "Ties",
  watch: "Watches",
};

/** Filterable grid. Cards glide into new positions when filters change. */
export function ProductGrid({ products, showCategory = false }: { products: Product[]; showCategory?: boolean }) {
  const [sort, setSort] = useState<Sort>("featured");
  const [type, setType] = useState<string>("all");
  const [cat, setCat] = useState<string>("all");

  const types = useMemo(() => ["all", ...new Set(products.map((p) => p.silhouette))], [products]);

  const list = useMemo(() => {
    const l = products.filter((p) => (type === "all" || p.silhouette === type) && (cat === "all" || p.category === cat));
    return [...l].sort((a, b) => {
      if (sort === "price-asc") return a.priceCents - b.priceCents;
      if (sort === "price-desc") return b.priceCents - a.priceCents;
      if (sort === "new") return Number(b.isNew) - Number(a.isNew);
      return Number(b.isFeatured) - Number(a.isFeatured);
    });
  }, [products, sort, type, cat]);

  return (
    <LayoutGroup>
      <div
        className="sticky z-30 -mx-5 mb-10 border-y border-line bg-paper/90 px-5 backdrop-blur-xl transition-[top] duration-[600ms] ease-out-expo md:-mx-10 md:px-10"
        style={{ top: "var(--header-offset, var(--header-h))" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-1 py-4">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {showCategory &&
              ["all", "men", "women", "couple"].map((c) => (
                <Tab key={c} active={cat === c} onClick={() => setCat(c)} group="cat">
                  {c === "all" ? "Everyone" : c}
                </Tab>
              ))}
            {!showCategory &&
              types.map((t) => (
                <Tab key={t} active={type === t} onClick={() => setType(t)} group="type">
                  {typeLabel[t] ?? t}
                </Tab>
              ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="eyebrow text-muted">Sort</span>
            {sorts.map((s) => (
              <Tab key={s.id} active={sort === s.id} onClick={() => setSort(s.id)} group="sort">
                {s.label}
              </Tab>
            ))}
          </div>
        </div>
      </div>

      <motion.p layout className="eyebrow mb-8 text-muted">
        {list.length} {list.length === 1 ? "piece" : "pieces"}
      </motion.p>

      <motion.div layout className="grid grid-cols-2 gap-x-3 gap-y-14 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </AnimatePresence>
      </motion.div>
    </LayoutGroup>
  );
}

function Tab({
  active,
  onClick,
  children,
  group,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  group: string;
}) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`eyebrow relative py-1 transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}>
      {children}
      {active && (
        <motion.span layoutId={`tab-${group}`} className="absolute inset-x-0 -bottom-0.5 h-px bg-ink" transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
      )}
    </button>
  );
}
