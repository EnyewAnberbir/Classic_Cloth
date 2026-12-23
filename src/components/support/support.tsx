"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/components/settings/settings-provider";

const EASE = [0.16, 1, 0.3, 1] as const;

/** 0909090909 → "0909 090 909"; +251 numbers are shown the local way. */
export function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^251/, "0");
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : raw;
}

/** tel: link in international form, so it dials from anywhere. */
export function telHref(raw: string) {
  const d = raw.replace(/\D/g, "");
  return `tel:${d.startsWith("0") ? `+251${d.slice(1)}` : d.startsWith("251") ? `+${d}` : d}`;
}

function PhoneIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path
        d="M6.6 3.5h2.6l1.4 4-2 1.3a12 12 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6A1.8 1.8 0 0 1 18.7 19 15.7 15.7 0 0 1 5 5.3a1.8 1.8 0 0 1 1.6-1.8Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** One line: "Need help? Call 0909 090 909". */
export function SupportLine() {
  const { store } = useSettings();
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] text-muted">
      <PhoneIcon />
      Need help? Call us on
      <a href={telHref(store.support_phone)} className="link text-ink">
        {formatPhone(store.support_phone)}
      </a>
    </p>
  );
}

/**
 * The support bubble in the corner: opens a card to call the store. On larger
 * screens it opens on its own once, a little after arriving, so nobody has to look for it.
 */
export function SupportPopup({ autoOpenAfter = 4000 }: { autoOpenAfter?: number }) {
  const { store } = useSettings();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // On phones the card would cover the form: there it waits to be tapped.
    if (sessionStorage.getItem("ethio-classic-support-seen") || !window.matchMedia("(min-width: 768px)").matches) return;
    const id = setTimeout(() => {
      setOpen(true);
      sessionStorage.setItem("ethio-classic-support-seen", "1");
    }, autoOpenAfter);
    return () => clearTimeout(id);
  }, [autoOpenAfter]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3 md:bottom-8 md:right-8">
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Customer support"
            className="w-[min(20rem,calc(100vw-2.5rem))] origin-bottom-right overflow-hidden border border-line bg-paper shadow-[0_24px_60px_-24px_rgb(11_11_11/0.35)]"
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8, transition: { duration: 0.2 } }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <div className="relative bg-ink px-6 pb-6 pt-5 text-paper">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center text-paper/60 transition-colors hover:text-paper"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
                </svg>
              </button>
              <p className="eyebrow text-paper/60">We are here</p>
              <p className="mt-3 font-serif text-[28px] leading-[1.05]">Call us for any support.</p>
            </div>
            <div className="px-6 py-5">
              <a
                href={telHref(store.support_phone)}
                className="group flex items-center gap-4"
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                  <span className="absolute inset-0 animate-ping rounded-full bg-ink/25 [animation-duration:2.2s]" />
                  <PhoneIcon className="relative h-[18px] w-[18px]" />
                </span>
                <span>
                  <span className="block font-serif text-[26px] leading-none tracking-[0.02em] transition-opacity group-hover:opacity-70">
                    {formatPhone(store.support_phone)}
                  </span>
                  <span className="mt-1.5 block text-[12px] text-muted">{store.support_hours}</span>
                </span>
              </a>
              <a href={telHref(store.support_phone)} className="btn btn-solid mt-5 w-full">
                Call now
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close support" : "Customer support: call us"}
        className="relative flex h-14 items-center gap-3 rounded-full bg-ink pl-5 pr-6 text-paper shadow-[0_14px_30px_-12px_rgb(11_11_11/0.55)]"
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.8, ease: EASE }}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
      >
        <motion.span animate={open ? { rotate: 0 } : { rotate: [0, -14, 12, -8, 0] }} transition={open ? {} : { duration: 0.9, repeat: Infinity, repeatDelay: 4 }}>
          <PhoneIcon className="h-[18px] w-[18px]" />
        </motion.span>
        <span className="eyebrow text-paper">{open ? "Close" : "Help"}</span>
      </motion.button>
    </div>
  );
}
