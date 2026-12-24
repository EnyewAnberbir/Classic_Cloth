import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getCategory, getProductsByCategory } from "@/lib/catalog";
import { GarmentRail } from "@/components/product/garment-rail";
import { ProductGrid } from "@/components/product/product-grid";
import { CollectionHero } from "./collection-hero";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/collections/[slug]">): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  return { title: category ? `${category.name}'s collection` : "Collection" };
}

export default async function CollectionPage({ params }: PageProps<"/[lang]/collections/[slug]">) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();
  const products = await getProductsByCategory(category.slug);

  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-20 md:px-10 md:pt-24">
      <CollectionHero
        eyebrow={`The ${category.name.toLowerCase()} collection`}
        title={category.name}
        tagline={category.tagline}
        description={category.description}
        count={products.length}
      />
      <GarmentRail products={products} />
      <ProductGrid products={products} />
    </div>
  );
}
