"use client";

import Link from "next/link";
import { usePathname } from "@/i18n/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { SignOutButton } from "@/app/[lang]/account/sign-out-button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const EASE = [0.16, 1, 0.3, 1] as const;

type Who = { email: string; admin: boolean } | null;

/** The person icon in the header, and what it opens: sign in, or the account and sign out. */
export function AccountMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // undefined while we do not know yet; null when signed out.
  const [who, setWho] = useState<Who | undefined>(isSupabaseConfigured ? undefined : null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  // Who is signed in. Re-read on every page, since signing in and out end in a navigation.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let live = true;
    const load = async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) return live && setWho(null);
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (live) setWho({ email: user.email ?? "", admin: profile?.role === "admin" });
    };
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => void load());
    return () => {
      live = false;
      sub.subscription.unsubscribe();
    };
  }, [pathname]);

  // Close on navigation, outside click and Escape.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const signedIn = !!who;
  const item = "block w-full px-5 py-3 text-left text-[13px] transition-colors hover:bg-mist focus-visible:bg-mist outline-none";

  return (
    <div ref={root} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={signedIn ? "Account menu, signed in" : "Account menu"}
        className="relative -m-2 flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5" strokeLinecap="round" />
        </svg>
        {/* A small dot says you are signed in. */}
        {signedIn && <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-ink" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role="menu"
            className="absolute right-0 top-full z-50 mt-4 w-60 border border-line bg-paper py-2 shadow-[0_18px_40px_-18px_rgb(11_11_11/0.25)]"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {who === undefined ? (
              <p className="px-5 py-3 text-[13px] text-muted">Loading…</p>
            ) : who ? (
              <>
                <p className="truncate px-5 pb-3 pt-2 text-[12px] text-muted" title={who.email}>
                  Signed in as
                  <span className="block truncate text-ink">{who.email}</span>
                </p>
                <div className="border-t border-line pt-1">
                  <Link role="menuitem" href="/account" className={item}>
                    My account
                  </Link>
                  <Link role="menuitem" href="/account/orders" className={item}>
                    My orders
                  </Link>
                  {who.admin && (
                    <Link role="menuitem" href="/admin" className={item}>
                      Dashboard
                    </Link>
                  )}
                  <SignOutButton role="menuitem" className={item} />
                </div>
              </>
            ) : (
              <>
                <p className="px-5 pb-2 pt-2 text-[12px] leading-relaxed text-muted">
                  Sign in to see your orders, or create an account.
                </p>
                <div className="border-t border-line pt-1">
                  <Link role="menuitem" href="/account/login" className={item}>
                    Sign in
                  </Link>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
