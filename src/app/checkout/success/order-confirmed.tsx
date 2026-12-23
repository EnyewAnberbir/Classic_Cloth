"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";

const EASE = [0.16, 1, 0.3, 1] as const;

export function OrderConfirmed() {
  const params = useSearchParams();
  const order = params.get("order");
  const demo = params.get("demo") === "1";

  return (
    <div>
      <svg viewBox="0 0 80 80" className="mx-auto h-20 w-20" aria-hidden>
        <motion.circle
          cx="40" cy="40" r="38" fill="none" stroke="currentColor" strokeWidth="1"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }}
        />
        <motion.path
          d="M26 41 L36 51 L55 31" fill="none" stroke="currentColor" strokeWidth="1.2"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
        />
      </svg>
      <motion.p className="eyebrow mt-10 text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
        Order {order ? `№ ${order}` : "received"}
      </motion.p>
      <motion.h1
        className="mt-4 font-serif text-[clamp(3.5rem,9vw,7.5rem)] leading-[0.85] tracking-[-0.02em]"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.4, ease: EASE }}
      >
        Thank you.
      </motion.h1>
      <motion.p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
        Your order is confirmed. We will write to you as soon as it leaves the atelier.
        {demo && <span className="mt-3 block text-[12px]">Demo order: connect Supabase to save real orders.</span>}
      </motion.p>
      <motion.div className="mx-auto mt-12 flex max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
        {/* The new order opens there first, so its progress can be followed. Demo orders are not saved. */}
        {!demo && (
          <Link href="/account/orders" className="btn btn-solid">
            View my orders
          </Link>
        )}
        <Link href="/collections" className="btn btn-outline">
          Continue exploring
        </Link>
      </motion.div>
    </div>
  );
}
