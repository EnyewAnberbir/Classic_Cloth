"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { usePathname } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useSettings } from "@/components/settings/settings-provider";

/** A quiet curtain: the wordmark settles while a hairline fills, once per browser session. */
export function Preloader() {
  // No curtain in front of the dashboard.
  const { brand } = useSettings();
  const [off] = useState(usePathname().startsWith("/admin"));
  const [show, setShow] = useState(!off);
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => String(Math.round(v)).padStart(3, "0"));
  const line = useTransform(count, [0, 100], [0, 1]);

  useEffect(() => {
    if (off) return;
    if (sessionStorage.getItem("ethio-classic-intro") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShow(false));
      return () => cancelAnimationFrame(id);
    }
    const controls = animate(count, 100, {
      duration: 1.8,
      ease: [0.65, 0, 0.35, 1],
      onComplete: () => {
        sessionStorage.setItem("ethio-classic-intro", "1");
        setShow(false);
      },
    });
    return () => controls.stop();
  }, [count, off]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="preloader"
          data-preloader
          className="fixed inset-0 z-[90] flex flex-col justify-between bg-paper p-5 md:p-10"
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex justify-between text-muted">
            <span className="eyebrow">{brand.house}</span>
            <span className="eyebrow">{brand.season}</span>
          </div>
          <div className="text-center">
            <div className="overflow-hidden">
              <motion.p
                className="font-serif text-[24vw] leading-[0.8] tracking-[0.12em] md:text-[17vw]"
                initial={{ y: "100%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {brand.name}
              </motion.p>
            </div>
          </div>
          <div className="flex items-end gap-6">
            <div className="h-px flex-1 bg-line">
              <motion.div className="h-px origin-left bg-ink" style={{ scaleX: line }} />
            </div>
            <motion.span className="eyebrow tabular-nums">{rounded}</motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
