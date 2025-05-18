"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { passage } from "@/components/film/passage";

/**
 * Runs on every navigation: a quick black veil lifts, and the page settles in beneath it.
 * Arriving from the film, the page instead rises out of the white light of the doorway.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [fromFilm] = useState(() => passage.active);
  useEffect(() => {
    passage.active = false;
  }, []);

  return (
    <>
      {fromFilm ? (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[86] bg-paper"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.6, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
        />
      ) : (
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
