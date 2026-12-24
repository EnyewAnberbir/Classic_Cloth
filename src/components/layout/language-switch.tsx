"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { LOCALE_COOKIE, LOCALE_NAMES, locales, type Locale } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/client";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Remembers the language for a year; the proxy serves every page in it from then on. */
function choose(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  // Both languages are separate prerendered trees, so the page is loaded again in the new one.
  window.location.reload();
}

/** The translate icon in the header, beside the account icon: English or Amharic. */
export function LanguageSwitch() {
  const t = useT("header.language");
  const current = useLocale();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<Locale | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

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

  // Opening the menu puts focus on the language in use, so arrow keys and Enter work at once.
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLButtonElement>("[aria-checked=true]")?.focus();
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(root.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
  };

  return (
    <div ref={root} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={t("current", { language: LOCALE_NAMES[current] })}
        title={t("label")}
        className="-m-2 flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-60"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m5 8 6 6" />
          <path d="m4 14 6-6 2-3" />
          <path d="M2 5h12" />
          <path d="M7 2h1" />
          <path d="m22 22-5-10-5 10" />
          <path d="M14 18h6" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role="menu"
            aria-label={t("label")}
            onKeyDown={onKeyDown}
            className="absolute right-0 top-full z-50 mt-4 w-48 border border-line bg-paper py-2 shadow-[0_18px_40px_-18px_rgb(11_11_11/0.25)]"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <p className="eyebrow px-5 pb-2 pt-1 text-muted">{t("label")}</p>
            {locales.map((locale) => {
              const active = locale === current;
              return (
                <button
                  key={locale}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  lang={locale}
                  disabled={leaving !== null}
                  onClick={() => {
                    if (active) return setOpen(false);
                    setLeaving(locale);
                    choose(locale);
                  }}
                  className="flex w-full items-center justify-between px-5 py-3 text-left text-[14px] outline-none transition-colors hover:bg-mist focus-visible:bg-mist disabled:cursor-wait"
                >
                  {LOCALE_NAMES[locale]}
                  {(leaving ?? current) === locale && (
                    <motion.span
                      layoutId="language-mark"
                      aria-hidden
                      className="h-1.5 w-1.5 rounded-full bg-ink"
                      transition={{ duration: 0.35, ease: EASE }}
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
