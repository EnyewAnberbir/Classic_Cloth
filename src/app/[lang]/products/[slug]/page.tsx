import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProduct, getProducts, getRelated } from "@/lib/catalog";
import { ProductCard } from "@/components/product/product-card";
import { SplitText } from "@/components/motion/split-text";
import { ProductDetail } from "./product-detail";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  return product ? { title: product.name, description: product.description } : { title: "Not found" };
}

export default function ProductPage({ params }: PageProps<"/[lang]/products/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid max-w-[1680px] gap-10 px-5 pt-24 md:grid-cols-2 md:px-10 md:pt-32">
          <div className="aspect-[4/5] animate-pulse bg-mist" />
          <div className="h-80 animate-pulse bg-mist" />
        </div>
      }
    >
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: PageProps<"/[lang]/products/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const related = await getRelated(product);

  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-24 md:px-10 md:pt-32">
      <ProductDetail product={product} />
      <section className="mt-40">
        <div className="mb-12 flex items-end justify-between border-b border-line pb-6">
          <SplitText as="h2" text="Complete the look" className="font-serif text-5xl leading-none tracking-[-0.02em] md:text-7xl" />
          <span className="eyebrow hidden text-muted md:block">Selected for you</span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-14 md:grid-cols-4 md:gap-x-5">
          {related.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
