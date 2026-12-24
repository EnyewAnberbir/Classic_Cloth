import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { PageHeader } from "../../_components/ui";
import { CollectionForm } from "../collection-form";

export const metadata: Metadata = { title: "Collection" };

const UUID = /^[0-9a-f-]{36}$/i;

/** /admin/collections/new creates one; /admin/collections/<id> edits it. */
export default async function CollectionPage({ params }: PageProps<"/[lang]/admin/collections/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const back = { href: "/admin/collections", label: "Collections" };

  if (id === "new") {
    const { count } = await supabase.from("categories").select("id", { count: "exact", head: true });
    return (
      <>
        <PageHeader eyebrow="Catalog" title="New collection" back={back} />
        <CollectionForm initial={{ slug: "", name: "", tagline: "", description: "", accent: "#0b0b0b", sort: (count ?? 0) + 1 }} />
      </>
    );
  }

  if (!UUID.test(id)) notFound();
  const { data } = await supabase.from("categories").select("id, slug, name, tagline, description, accent, sort").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <>
      <PageHeader eyebrow="Catalog" title={data.name} back={back} />
      <CollectionForm initial={data} />
    </>
  );
}
