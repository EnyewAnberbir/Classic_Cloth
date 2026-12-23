"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

const TEXT =
  "Ethio Classic makes a wardrobe for a slower kind of elegance. Dense knits, pressed wool, fine silk and honest metal, cut in small runs and meant to be worn for years, not seasons.";
const EMPHASIS = /slower|elegance\.|years,/;

/** Each word darkens from grey to ink as it scrolls through the viewport. */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = TEXT.split(" ");
  return (
    <section className="mx-auto max-w-[1680px] px-5 py-40 md:px-10 md:py-56">
      <div className="grid gap-10 md:grid-cols-[1fr_3fr]">
        <p className="eyebrow text-muted">The house</p>
        <p ref={ref} className="flex flex-wrap font-serif text-[clamp(2.2rem,4.6vw,4.6rem)] leading-[1.06] tracking-[-0.015em]">
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} italic={EMPHASIS.test(w)}>
              {w}
            </Word>
          ))}
        </p>
      </div>
    </section>
  );
}

function Word({
  children,
  progress,
  range,
  italic,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
  italic: boolean;
}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className={`mr-[0.24em] ${italic ? "italic" : ""}`}>
      {children}
    </motion.span>
  );
}
