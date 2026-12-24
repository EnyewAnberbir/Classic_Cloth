import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminNav } from "./_components/admin-nav";

export async function generateMetadata(): Promise<Metadata> {
  const { brand } = await getSettings();
  return {
    title: { default: "Dashboard", template: `%s · ${brand.name} Admin` },
    robots: { index: false, follow: false },
  };
}

export default function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  return (
    <Suspense fallback={<Shell />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-xl px-6 py-32">
        <p className="eyebrow text-muted">Admin</p>
        <h1 className="mt-4 font-serif text-5xl">Connect Supabase first.</h1>
        <p className="mt-4 text-[15px] text-muted">
          Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env, then restart the dev server.
        </p>
      </div>
    );
  }
  const [{ profile, user }, { brand }] = await Promise.all([requireAdmin(), getSettings()]);
  return (
    <div className="min-h-svh bg-[#fafaf9] md:grid md:grid-cols-[240px_1fr]">
      <AdminNav name={profile.full_name || user.email || "Admin"} brand={brand.name} />
      <div className="min-w-0 px-5 pb-24 pt-6 md:px-10 md:pt-10">{children}</div>
    </div>
  );
}

function Shell() {
  return (
    <div className="min-h-svh bg-[#fafaf9] md:grid md:grid-cols-[240px_1fr]">
      <div className="hidden border-r border-line bg-paper md:block" />
      <div className="px-10 pt-10">
        <div className="h-10 w-64 animate-pulse bg-mist" />
        <div className="mt-8 h-64 animate-pulse bg-mist" />
      </div>
    </div>
  );
}
