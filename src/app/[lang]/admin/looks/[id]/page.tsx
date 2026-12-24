import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import type { ColorOption } from "@/lib/types";
import { PageHeader } from "../../_components/ui";
import { LookForm, type PickProduct } from "../look-form";
import type { LookInput } from "../actions";

export const metadata: Metadata = { title: "Look" };

const UUID = /^[0-9a-f-]{36}$/i;

/** /admin/looks/new creates a look; /admin/looks/<id> edits it. */
export default async function LookPage({ params }: PageProps<"/[lang]/admin/looks/[id]">) {
  const { id } = await params;
  if (id !== "new" && !UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const back = { href: "/admin/looks", label: "Looks" };

  const [{ data: categories }, { data: productRows }] = await Promise.all([
    supabase.from("categories").select("id, name").order("sort"),
    supabase.from("products").select("id, name, slug, silhouette, colors, categories(name)").order("name"),
  ]);
  const products: PickProduct[] = ((productRows ?? []) as unknown as {
    id: string;
    name: string;
    slug: string;
    silhouette: string;
    colors: ColorOption[];
    categories: { name: string } | null;
  }[]).map((p) => ({ id: p.id, name: p.name, slug: p.slug, silhouette: p.silhouette, colors: p.colors, category: p.categories?.name ?? "" }));

  if (id === "new") {
    const { count } = await supabase.from("looks").select("id", { count: "exact", head: true });
    const n = (count ?? 0) + 1;
    const initial: LookInput = {
      slug: "",
      number: String(n).padStart(2, "0"),
      category_id: categories?.[0]?.id ?? "",
      name: "",
      tone: "",
      mood: "",
      model_image: "",
      width: 520,
      height: 1024,
      sort: n,
      is_active: true,
      pieces: [],
    };
    return (
      <>
        <PageHeader eyebrow="Showroom" title="New look" back={back} />
        <LookForm initial={initial} categories={categories ?? []} products={products} />
      </>
    );
  }

  const { data: look } = await supabase
    .from("looks")
    .select("*, look_pieces(product_id, color_name, image, kind, file, anchor_x, anchor_y, sort)")
    .eq("id", id)
    .maybeSingle();
  if (!look) notFound();

  const initial: LookInput = {
    id: look.id,
    slug: look.slug,
    number: look.number,
    category_id: look.category_id,
    name: look.name,
    tone: look.tone,
    mood: look.mood,
    model_image: look.model_image,
    width: look.width,
    height: look.height,
    sort: look.sort,
    is_active: look.is_active,
    pieces: ((look.look_pieces ?? []) as (LookInput["pieces"][number] & { sort: number })[])
      .sort((a, b) => a.sort - b.sort)
      .map((p) => ({
        product_id: p.product_id,
        color_name: p.color_name,
        image: p.image,
        kind: p.kind,
        file: p.file,
        anchor_x: p.anchor_x,
        anchor_y: p.anchor_y,
      })),
  };

  return (
    <>
      <PageHeader eyebrow={`Showroom · Look ${look.number}`} title={look.name} back={back} />
      <LookForm initial={initial} categories={categories ?? []} products={products} />
    </>
  );
}
