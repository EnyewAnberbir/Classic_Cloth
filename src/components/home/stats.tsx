"use client";

import { motion } from "motion/react";

const codes = [
  { n: "01", title: "Small runs", body: "Every piece is made in limited numbers and restocked only when it earns its place." },
  { n: "02", title: "Natural fibres", body: "Merino, cashmere, worsted wool, cotton poplin and mulberry silk. Nothing that pills by spring." },
  { n: "03", title: "Complimentary returns", body: "Thirty days to decide, at home, in your own light. Shipping is on us over ETB 28,500." },
  { n: "04", title: "Private styling", body: "Book an appointment and we will assemble a look around one piece you already love." },
];

/** The house codes: four promises, set like a colophon. */
export function Stats() {
  return (
    <section className="mx-auto grid max-w-[1680px] gap-x-8 gap-y-14 px-5 md:grid-cols-4 md:px-10">
      {codes.map((c, i) => (
        <motion.div
          key={c.n}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 1, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="border-t border-ink pt-6"
        >
          <p className="eyebrow text-muted">{c.n}</p>
          <p className="mt-6 font-serif text-3xl leading-tight">{c.title}</p>
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-muted">{c.body}</p>
        </motion.div>
      ))}
    </section>
  );
}
