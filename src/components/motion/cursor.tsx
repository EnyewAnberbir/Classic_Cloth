"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { usePathname } from "@/i18n/navigation";
import { useEffect, useState } from "react";

/** A blend-mode cursor that swells over links and shows a label from data-cursor. */
export function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 });
  const [label, setLabel] = useState<string | null>(null);
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  // The dashboard is a working tool: it keeps the native cursor.
  const off = usePathname().startsWith("/admin");

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine || off) return;
    document.documentElement.classList.add("has-cursor");

    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target as HTMLElement | null;
      const labelled = target?.closest<HTMLElement>("[data-cursor]");
      setLabel(labelled?.dataset.cursor ?? null);
      setHover(Boolean(target?.closest("a, button, [role=button], input, select, label")));
    };
    const d = () => setDown(true);
    const u = () => setDown(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", d);
    window.addEventListener("pointerup", u);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", d);
      window.removeEventListener("pointerup", u);
    };
  }, [x, y, off]);

  if (off) return null;

  const size = label ? 88 : hover ? 44 : 10;

  return (
    <motion.div
      aria-hidden
      data-cursor-dot
      className="pointer-events-none fixed left-0 top-0 z-[100] hidden items-center [@media(hover:hover)_and_(pointer:fine)]:flex justify-center rounded-full bg-white text-[9px] font-medium uppercase tracking-[0.25em] text-black mix-blend-difference"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: size, height: size, scale: down ? 0.8 : 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
    >
      {label && (
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="whitespace-nowrap px-2 text-center text-black">
          {label}
        </motion.span>
      )}
    </motion.div>
  );
}
