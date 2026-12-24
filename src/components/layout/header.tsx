"use client";

import Link from "next/link";
import { usePathname } from "@/i18n/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useState } from "react";
import { cart, useCart } from "@/components/cart/cart-store";
import { useSettings } from "@/components/settings/settings-provider";
import { AccountMenu } from "./account-menu";

const EASE = [0.16, 1, 0.3, 1] as const;

const nav = [
  { href: "/showroom", label: "Showroom" },
  { href: "/collections", label: "Collections" },
  { href: "/account", label: "Account" },
];

export function Header() {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const { count, bump } = useCart();
  const { shipping, brand } = useSettings();
  const shippingNote = shipping.note;

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 200 && !menu);
    // Stay clear over the film on the home page.
    setSolid(y > 24 && !document.documentElement.hasAttribute("data-cinema"));
  });

  // Close the menu and bring the header back when the route changes: a page arrives
  // at the top, so a header tucked away while scrolling the last one must show again.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setMenu(false);
    setHidden(false);
    setSolid(false);
  }

  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  // Lets sticky bars sit just under the header, or at the very top while it is tucked away.
  useEffect(() => {
    document.documentElement.style.setProperty("--header-offset", hidden ? "0px" : "var(--header-h)");
  }, [hidden]);

  // The admin dashboard has its own navigation. The home page is the film alone: the house wears
  // the name on its roof, and the header waits in the showroom beyond the door.
  if (pathname.startsWith("/admin") || pathname === "/") return null;

  return (
    <>
      <motion.header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-700 ${
          solid && !menu ? "border-b border-line bg-paper/90 backdrop-blur-xl" : "border-b border-transparent"
        }`}
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <div className="mx-auto grid h-16 max-w-[1680px] grid-cols-[1fr_auto_1fr] items-center px-5 md:h-[72px] md:px-10">
          {/* Keeps the name centred; the links sit on the right. */}
          <span className="hidden lg:block" aria-hidden />
          <button
            className="eyebrow flex items-center gap-3 justify-self-start lg:hidden"
            onClick={() => setMenu((m) => !m)}
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
          >
            <span className="relative block h-2.5 w-6">
              <motion.span className="absolute left-0 top-0 h-px w-6 bg-current" animate={menu ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }} />
              <motion.span className="absolute bottom-0 left-0 h-px w-6 bg-current" animate={menu ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} />
            </span>
            {menu ? "Close" : "Menu"}
          </button>

          <Link href="/" aria-label={`${brand.name} home`} className="whitespace-nowrap font-serif text-[clamp(17px,5.2vw,26px)] leading-none tracking-[0.2em] md:text-[30px] md:tracking-[0.32em]">
            {brand.name}
          </Link>

          <div className="flex items-center justify-end gap-4 md:gap-7">
            {nav
              .filter((item) => item.href !== "/account")
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                  className="eyebrow link hidden lg:inline-block"
                >
                  {item.label}
                </Link>
              ))}
            <button
              onClick={() => cart.open()}
              data-bag-target
              className="eyebrow link flex items-center gap-1.5"
              aria-label={`Open bag, ${count} items`}
            >
              Bag
              <span className="relative inline-block min-w-[1.6em] overflow-hidden text-center tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={bump + ":" + count}
                    className="inline-block"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                  >
                    ({count})
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>
            <AccountMenu />
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-40 flex flex-col bg-paper px-5 pb-10 pt-28 md:px-10 lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
            data-lenis-prevent
          >
            <nav className="flex-1" aria-label="Mobile">
              {nav.map((item, i) => (
                <div key={item.href} className="overflow-hidden border-b border-line">
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    transition={{ delay: 0.3 + i * 0.06, duration: 0.8, ease: EASE }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setMenu(false)}
                      aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                      className={`flex items-baseline justify-between py-3.5 font-serif text-[1.75rem] leading-none transition-colors md:py-4 md:text-4xl ${
                        pathname.startsWith(item.href) ? "text-ink" : "text-ink/80 hover:text-ink"
                      }`}
                    >
                      {item.label}
                      <span className="eyebrow text-muted">0{i + 1}</span>
                    </Link>
                  </motion.div>
                </div>
              ))}
            </nav>
            <motion.p
              className="eyebrow text-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              {shippingNote}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
