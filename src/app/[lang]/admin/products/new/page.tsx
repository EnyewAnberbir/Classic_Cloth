import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { PageHeader } from "../../_components/ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  const { supabase } = await requireAdmin();
  const { data: categories } = await supabase.from("categories").select("id, name").order("sort");

  return (
    <>
      <PageHeader eyebrow="Catalog" title="New product" back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm
        categories={categories ?? []}
        initial={{
          slug: "",
          name: "",
          category_id: categories?.[0]?.id ?? "",
          description: "",
          materials: "",
          price_cents: 0,
          compare_at_cents: null,
          silhouette: "shirt",
          pair_silhouette: null,
          colors: [{ name: "Black", hex: "#151515", image: "" }],
          sizes: ["XS", "S", "M", "L", "XL"],
          tags: [],
          is_active: true,
          is_featured: false,
          is_new: true,
          images: [],
          stock: {},
        }}
      />
    </>
  );
}
