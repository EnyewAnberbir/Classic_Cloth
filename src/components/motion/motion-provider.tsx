"use client";

import { MotionConfig } from "motion/react";

/** Honours the visitor's reduced-motion setting for every animation on the site. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </MotionConfig>
  );
}
