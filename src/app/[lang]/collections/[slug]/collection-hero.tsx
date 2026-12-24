"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { SplitText } from "@/components/motion/split-text";

const EASE = [0.16, 1, 0.3, 1] as const;

export function CollectionHero({
  eyebrow,
  title,
  tagline,
  description,
  count,
}: {
  eyebrow: string;
  title: string;
  tagline?: string;
  description?: string;
  count: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "28%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <div ref={ref} className="relative mb-4 overflow-hidden pb-12 pt-10 md:pb-16 md:pt-16">
      <motion.div style={{ y, opacity: fade }}>
        <div className="flex items-center justify-between">
          <motion.p className="eyebrow text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.2 }}>
            {eyebrow}
          </motion.p>
          <motion.p className="eyebrow text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.3 }}>
            {count} pieces
          </motion.p>
        </div>
        <SplitText
          as="h1"
          by="letter"
          text={title}
          inView={false}
          stagger={0.035}
          className="mt-6 font-serif text-[clamp(4.5rem,17vw,17rem)] leading-[0.8] tracking-[-0.03em]"
        />
        <div className="mt-10 grid gap-6 border-t border-line pt-6 md:grid-cols-[1fr_1fr]">
          {tagline && (
            <motion.p
              className="font-serif text-3xl italic leading-tight md:text-4xl"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.5, ease: EASE }}
            >
              {tagline}
            </motion.p>
          )}
          {description && (
            <motion.p
              className="max-w-md text-[15px] leading-relaxed text-muted md:justify-self-end"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.6, ease: EASE }}
            >
              {description}
            </motion.p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
