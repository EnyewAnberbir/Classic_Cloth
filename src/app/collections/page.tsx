import type { Metadata } from "next";
import { getProducts, getSettings } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/product-grid";
import { CollectionHero } from "./[slug]/collection-hero";

export async function generateMetadata(): Promise<Metadata> {
  const { collections_page } = await getSettings();
  return { title: collections_page.title };
}

export default async function AllProducts() {
  const [products, { collections_page: copy }] = await Promise.all([getProducts(), getSettings()]);
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-20 md:px-10 md:pt-24">
      <CollectionHero
        eyebrow={copy.eyebrow}
        title={copy.title}
        tagline={copy.tagline}
        description={copy.description}
        count={products.length}
      />
      <ProductGrid products={products} showCategory />
    </div>
  );
}
