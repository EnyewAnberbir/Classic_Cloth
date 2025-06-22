import Link from "next/link";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";
import { SplitText } from "@/components/motion/split-text";
import { Reveal } from "@/components/motion/reveal";

/** The Atelier: every piece from the showroom looks. */
export function Atelier({ products, cta }: { products: Product[]; cta: { href: string; label: string } }) {
  return (
    <section className="mx-auto max-w-[1680px] px-5 md:px-10">
      <div className="grid gap-12 lg:grid-cols-[1fr_2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow text-muted">The Atelier</p>
          <SplitText
            as="h2"
            text="Five pieces, three ways to wear them."
            className="mt-5 font-serif text-[clamp(2.8rem,5vw,5rem)] leading-[0.95] tracking-[-0.02em]"
          />
          <Reveal delay={0.2} y={16}>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-muted">
              A cable half-zip, a poplin shirt, a pleated trouser, a silk tie and a dress watch. Each comes in the three
              colour stories of the showroom.
            </p>
            <Link href={cta.href} className="btn btn-outline mt-10">
              {cta.label}
            </Link>
          </Reveal>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-14 md:gap-x-5">
          {products.map((p, i) => (
            <div key={p.id} className={i === 0 ? "col-span-2" : ""}>
              <ProductCard
                product={p}
                index={i}
                sizes={i === 0 ? "(max-width: 1024px) 100vw, 60vw" : "(max-width: 1024px) 50vw, 30vw"}
                ratio={i === 0 ? "aspect-[4/5] sm:aspect-[16/11]" : undefined}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
