import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";
import { Badge, Empty, PageHeader } from "../_components/ui";
import { RoleButton } from "./role-button";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/[lang]/admin/customers">) {
  const { supabase, user } = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  let query = supabase.from("profiles").select("id, full_name, email, role, created_at").order("created_at", { ascending: false }).limit(500);
  if (q) {
    const safe = q.replace(/[%,()]/g, "");
    query = query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const [{ data, error }, { data: orders }] = await Promise.all([
    query,
    supabase.from("orders").select("user_id, total_cents, status").not("user_id", "is", null),
  ]);

  const totals = new Map<string, { count: number; spent: number }>();
  for (const o of orders ?? []) {
    const t = totals.get(o.user_id!) ?? { count: 0, spent: 0 };
    t.count += 1;
    if (o.status !== "cancelled" && o.status !== "pending") t.spent += o.total_cents;
    totals.set(o.user_id!, t);
  }

  return (
    <>
      <PageHeader eyebrow="People" title="Customers" />
      <form className="mb-5 flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search by name or email" className="a-input max-w-xs" />
        <button className="a-btn a-btn-ghost">Search</button>
      </form>
      {error ? (
        <Empty>{error.message}</Empty>
      ) : (data ?? []).length === 0 ? (
        <Empty>No accounts found.</Empty>
      ) : (
        <div className="a-card overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Joined</th>
                <th className="text-right">Orders</th>
                <th className="text-right">Spent</th>
                <th>Role</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((p) => {
                const t = totals.get(p.id);
                return (
                  <tr key={p.id}>
                    <td className="font-medium">{p.full_name || "—"}</td>
                    <td>
                      {p.email ? (
                        <a href={`mailto:${p.email}`} className="hover:underline">
                          {p.email}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="whitespace-nowrap text-muted">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="text-right tabular-nums">{t?.count ?? 0}</td>
                    <td className="text-right tabular-nums">{money(t?.spent ?? 0)}</td>
                    <td>
                      <Badge tone={p.role}>{p.role}</Badge>
                    </td>
                    <td className="text-right">
                      <RoleButton userId={p.id} role={p.role} self={p.id === user.id} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
