"use client";

import Lenis from "lenis";
import { usePathname } from "@/i18n/navigation";
import { useEffect, useRef } from "react";

let current: Lenis | null = null;

/** Scrolls the page smoothly, through Lenis when it is running. */
export function scrollToY(y: number, duration = 1.6) {
  if (current) current.scrollTo(y, { duration, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

/** Puts the page at `y` at once, keeping Lenis in step: for driving a scroll frame by frame. */
export function jumpToY(y: number) {
  if (current) current.scrollTo(y, { immediate: true });
  else window.scrollTo(0, y);
}

/** Holds the page still (for a transition) or lets it go again. */
export function lockScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
  if (current) {
    if (locked) current.stop();
    else current.start();
  }
}

export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null);
  const pathname = usePathname();
  // The dashboard scrolls natively: long forms and tables read better without easing.
  const off = pathname.startsWith("/admin");

  useEffect(() => {
    if (off || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    lenis.current = l;
    current = l;
    let raf = 0;
    const loop = (t: number) => {
      l.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      l.destroy();
      lenis.current = null;
      current = null;
    };
  }, [off]);

  useEffect(() => {
    lenis.current?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}
