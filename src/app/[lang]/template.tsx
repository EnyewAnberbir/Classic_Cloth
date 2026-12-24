"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { passage } from "@/components/film/passage";

/**
 * Runs on every navigation: a quick black veil lifts, and the page settles in beneath it.
 * Arriving from the film there is no veil: the film's last frame is still held over the window
 * (see passage.ts), and the showroom fades it away itself once its rooms are on screen.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [fromFilm] = useState(() => passage.active);
  useEffect(() => {
    passage.active = false;
  }, []);

  return (
    <>
      {!fromFilm && (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[85] origin-top bg-ink"
          initial={{ scaleY: 1 }}
          animate={{ scaleY: 0 }}
          transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
        />
      )}
      <motion.div
        initial={fromFilm ? { opacity: 1, scale: 1.04 } : { opacity: 0, y: 24 }}
        animate={fromFilm ? { opacity: 1, scale: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: fromFilm ? 2 : 1, delay: fromFilm ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
