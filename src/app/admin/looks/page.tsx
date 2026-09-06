import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { Badge, Empty, Notice, PageHeader, Thumb } from "../_components/ui";

export const metadata: Metadata = { title: "Showroom looks" };

type Row = {
  id: string;
  slug: string;
  number: string;
  name: string;
  tone: string;
  model_image: string;
  is_active: boolean;
  sort: number;
  categories: { id: string; name: string } | null;
  look_pieces: { count: number }[];
};

export default async function LooksPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("looks")
    .select("id, slug, number, name, tone, model_image, is_active, sort, categories(id, name), look_pieces(count)")
    .order("sort");
  const rows = (data ?? []) as unknown as Row[];
  const rooms = [...new Map(rows.map((r) => [r.categories?.id ?? "", r.categories?.name ?? "No collection"])).entries()];

  return (
    <>
      <PageHeader eyebrow="Showroom" title="Looks">
        <Link href="/admin/looks/new" className="a-btn a-btn-solid">
          New look
        </Link>
        <Link href="/showroom" target="_blank" className="a-btn a-btn-ghost">
          View showroom ↗
        </Link>
      </PageHeader>

      {error && (
        <Notice>
          {error.code === "PGRST205" || error.code === "42P01"
            ? "The looks table does not exist yet. Run the admin migrations in the Supabase SQL editor; until then the showroom uses the built-in looks."
            : error.message}
        </Notice>
      )}

      {!error && rows.length === 0 && (
        <Empty>
          No looks in the database yet: the showroom is showing the built-in looks. Run{" "}
          <code>20261209120100_showroom_looks.sql</code> to bring them into the CMS, or create one.
        </Empty>
      )}

      {rooms.map(([roomId, roomName]) => (
        <section key={roomId} className="mb-10">
          <h2 className="eyebrow mb-3 text-muted">{roomName}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {rows
              .filter((r) => (r.categories?.id ?? "") === roomId)
              .map((l) => (
                <Link key={l.id} href={`/admin/looks/${l.id}`} className="a-card group block p-3 transition-colors hover:border-ink">
                  <Thumb src={l.model_image} className="aspect-[1/2] w-full" />
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="eyebrow text-muted">Look {l.number}</p>
                      <p className="truncate font-serif text-xl leading-tight group-hover:underline">{l.name}</p>
                      <p className="text-[12px] text-muted">
                        {l.tone} · {l.look_pieces?.[0]?.count ?? 0} pieces
                      </p>
                    </div>
                    {!l.is_active && <Badge tone="archived">Hidden</Badge>}
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
