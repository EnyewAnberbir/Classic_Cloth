"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/components/settings/settings-provider";

const links = [
  ["Collections", "/collections"],
  ["Showroom", "/showroom"],
  ["Account", "/account"],
  ["Bag", "/cart"],
] as const;

export function Footer() {
  const pathname = usePathname();
  const { footer } = useSettings();
  // The home page ends on the film's last frame, at the showroom door; the dashboard has its own frame.
  if (pathname === "/" || pathname.startsWith("/admin")) return null;
  return (
    <footer className="mt-24 border-t border-line px-5 py-6 md:px-10">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-8 gap-y-3 text-muted">
        <span className="eyebrow">{footer.copyright}</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="eyebrow link hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
