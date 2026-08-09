"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/account/actions";

const items = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/looks", label: "Showroom looks" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/media", label: "Media" },
];

export function AdminNav({ name, brand }: { name: string; brand: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="border-b border-line bg-paper md:sticky md:top-0 md:flex md:h-svh md:flex-col md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-5 py-5 md:block md:px-6 md:py-7">
        <Link href="/admin" className="block">
          <span className="font-serif text-[26px] leading-none tracking-[0.32em]">{brand}</span>
          <span className="eyebrow mt-1 block text-muted">Admin</span>
        </Link>
        <button className="a-btn a-btn-ghost md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <nav className={`${open ? "block" : "hidden"} px-3 pb-4 md:block md:flex-1 md:overflow-y-auto`} aria-label="Admin">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            onClick={() => setOpen(false)}
            aria-current={active(i.href) ? "page" : undefined}
            className={`flex items-center justify-between px-3 py-2.5 text-[13px] transition-colors ${
              active(i.href) ? "bg-ink text-paper" : "text-ink/75 hover:bg-mist hover:text-ink"
            }`}
          >
            {i.label}
          </Link>
        ))}
      </nav>

      <div className={`${open ? "block" : "hidden"} border-t border-line px-6 py-5 md:block`}>
        <p className="truncate text-[12px] text-muted" title={name}>
          {name}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/" className="a-btn a-btn-ghost" target="_blank">
            View store ↗
          </Link>
          <form action={signOut}>
            <button className="a-btn a-btn-ghost">Sign out</button>
          </form>
        </div>
      </div>
    </aside>
  );
}
