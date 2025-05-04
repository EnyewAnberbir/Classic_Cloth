"use client";

import { motion } from "motion/react";

/** Slides each word (or letter) up from behind a mask. Words never break mid-word. */
export function SplitText({
  text,
  by = "word",
  className,
  delay = 0,
  stagger = 0.06,
  inView = true,
  as: Tag = "span",
}: {
  text: string;
  by?: "word" | "letter";
  className?: string;
  delay?: number;
  stagger?: number;
  inView?: boolean;
  as?: "span" | "h1" | "h2" | "h3" | "p";
}) {
  const words = text.split(" ");
  const animate = { y: "0%", rotate: 0, opacity: 1 };
  let n = 0;

  const piece = (content: string, key: number) => (
    <span key={key} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
      <motion.span
        className="inline-block"
        initial={{ y: "110%", rotate: 6, opacity: 0 }}
        {...(inView ? { whileInView: animate, viewport: { once: true, margin: "-5% 0px" } } : { animate })}
        transition={{ duration: 0.9, delay: delay + n++ * stagger, ease: [0.16, 1, 0.3, 1] }}
      >
        {content}
      </motion.span>
    </span>
  );

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, w) => (
        <span key={w} className="inline-block whitespace-nowrap" style={{ marginRight: w < words.length - 1 ? "0.25em" : undefined }}>
          {by === "word" ? piece(word, 0) : Array.from(word).map((ch, i) => piece(ch, i))}
        </span>
      ))}
    </Tag>
  );
}
