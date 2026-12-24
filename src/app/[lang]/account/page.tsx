import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LiveOrders } from "@/components/orders/live-orders";
import { money } from "@/lib/format";
import { orderChannel, orderFlags } from "@/lib/order-updates";
import { createClient } from "@/lib/supabase/server";
import { OrderPrompts } from "./order-prompts";
import { asksFor, isCompleted, needsPayment, statusLabel, type OrderStatus } from "./orders/status";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-32 md:px-10 md:pt-44">
      <Suspense fallback={<div className="h-64 animate-pulse bg-mist" />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

async function AccountContent() {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <div className="grid gap-10 border-t border-ink pt-8 md:grid-cols-2">
        <h1 className="font-serif text-[clamp(3rem,6vw,5.5rem)] leading-[0.9] tracking-[-0.02em]">Your account is almost ready.</h1>
        <div className="md:pt-4">
          <p className="max-w-md text-[15px] leading-relaxed text-muted">
            Add your Supabase URL and anon key to <code className="text-ink">.env.local</code> to switch on sign in, order history and saved bags.
          </p>
          <Link href="/account/login" className="btn btn-outline mt-8">
            Preview the sign-in page
          </Link>
        </div>
      </div>
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const [{ data: orders }, { data: profile }] = await Promise.all([
    supabase
      .from("orders")
      // "*": received_at and payment_failed_at exist once the confirmation migration has run.
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);
  const isAdmin = profile?.role === "admin";
  const recent = (orders ?? []).map((o) => {
    const address = (o.shipping_address ?? {}) as { delivery?: string; payment?: { method?: string } | null };
    return {
      id: o.id as string,
      number: o.number as number,
      status: o.status as OrderStatus,
      total: o.total_cents as number,
      createdAt: o.created_at as string,
      deliveredAt: (o.fulfilled_at as string | null | undefined) ?? null,
      pickup: address.delivery === "pickup",
      method: address.payment?.method ?? null,
      ...orderFlags(o),
    };
  });

  return (
    <>
      <LiveOrders channel={orderChannel(user.id)} />
      {/* A delivery to confirm, or a payment to make again. */}
      <OrderPrompts asks={asksFor(recent)} />
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-10">
        <div>
          <p className="eyebrow text-muted">Signed in as {user.email}</p>
          <h1 className="mt-4 font-serif text-[clamp(3.5rem,8vw,7rem)] leading-[0.85] tracking-[-0.02em]">
            Welcome, {(user.user_metadata.full_name as string | undefined)?.split(" ")[0] ?? "back"}.
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          {isAdmin && (
            <Link href="/admin" className="btn btn-solid">
              Admin dashboard
            </Link>
          )}
          <SignOutButton className="btn btn-outline" />
        </div>
      </div>

      <div className="mt-16 flex items-baseline justify-between gap-6">
        <h2 className="eyebrow">Recent orders</h2>
        <Link href="/account/orders" className="eyebrow link">
          View all orders →
        </Link>
      </div>
      <ul className="mt-6 border-t border-line">
        {recent.length === 0 && <li className="border-b border-line py-8 text-muted">No orders yet.</li>}
        {recent.map((o) => (
          <li key={o.id} className="border-b border-line">
            <Link
              href="/account/orders"
              className="grid grid-cols-2 items-center gap-4 py-6 transition-colors hover:bg-mist/60 md:grid-cols-4"
            >
              <span className="font-serif text-2xl">№ {o.number}</span>
              <span className={`eyebrow ${needsPayment(o) ? "text-[#b42318]" : isCompleted(o) || o.status === "cancelled" ? "text-muted" : ""}`}>{statusLabel(o)}</span>
              <span className="text-[13px] text-muted">{new Date(o.createdAt).toLocaleDateString()}</span>
              <span className="text-right tabular-nums">{money(o.total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
