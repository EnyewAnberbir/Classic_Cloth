import type { Metadata } from "next";
import { getProducts, getSettings } from "@/lib/catalog";
import { GarmentRail } from "@/components/product/garment-rail";
import { ProductGrid } from "@/components/product/product-grid";

export async function generateMetadata(): Promise<Metadata> {
  const { collections_page } = await getSettings();
  return { title: collections_page.title };
}

export default async function AllProducts() {
  const [products, { collections_page: copy }] = await Promise.all([getProducts(), getSettings()]);
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-20 md:px-10 md:pt-24">
      <h1 className="sr-only">{copy.title}</h1>
      <GarmentRail products={products} />
      <ProductGrid products={products} showCategory />
    </div>
  );
}
