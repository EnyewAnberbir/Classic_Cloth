"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SupportLine } from "@/components/support/support";

const EASE = [0.16, 1, 0.3, 1] as const;

export type ProgressState = { status: "working" } | { status: "done" } | { status: "error"; message: string };

/** The words of the overlay, for paying again rather than placing an order. */
export type ProgressCopy = { label: string; stages: string[]; working: string; failed: string; done: string; retry: string };

/**
 * The full-screen moment between "Pay" and the confirmation: the order is placed
 * while each stage ticks off. Stages advance on their own, never past the last one
 * until the order really exists; then the rest complete and `onFinished` runs.
 */
export function OrderProgress({
  state,
  methodLabel,
  pickup,
  onFinished,
  onRetry,
  copy,
}: {
  state: ProgressState;
  methodLabel: string;
  pickup: boolean;
  onFinished: () => void;
  onRetry: () => void;
  copy?: Partial<ProgressCopy>;
}) {
  const stages = copy?.stages ?? [
    "Securing your payment",
    `Confirming with ${methodLabel}`,
    "Reserving your pieces",
    pickup ? "Preparing it for collection" : "Booking your courier",
  ];
  const [reached, setReached] = useState(0);
  const done = state.status === "done";
  const failed = state.status === "error";
  // Everything is ticked once the order exists.
  const shown = done ? stages.length : reached;

  // Walk the stages briskly while we wait, holding on the last one.
  useEffect(() => {
    if (done || failed) return;
    const id = setInterval(() => setReached((r) => Math.min(r + 1, stages.length - 1)), 300);
    return () => clearInterval(id);
  }, [done, failed, stages.length]);

  // Leave as soon as the seal has closed: a beat, not a wait.
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(onFinished, 700);
    return () => clearTimeout(id);
  }, [done, onFinished]);

  // Hold the page still underneath.
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  const progress = done ? 1 : failed ? reached / stages.length : (reached + 0.6) / stages.length;

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={copy?.label ?? "Placing your order"}
      className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-paper/95 px-5 py-10 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* The progress hairline along the top of the screen. */}
      <div className="absolute inset-x-0 top-0 h-[2px] bg-line">
        <motion.div
          className={`h-full origin-left ${failed ? "bg-ink/40" : "bg-ink"}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </div>

      <motion.div
        className="w-full max-w-md text-center"
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
      >
        <Seal done={done} failed={failed} />

        <AnimatePresence mode="wait">
          <motion.div
            key={state.status}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <p className="eyebrow mt-10 text-muted">
              {done ? "Confirmed" : failed ? (copy?.failed ?? "Not placed") : (copy?.working ?? "Your order is in progress")}
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.4rem,7vw,3.6rem)] leading-[0.95] tracking-[-0.02em]">
              {done ? (copy?.done ?? "It is yours.") : failed ? "Something went wrong." : "One moment…"}
            </h2>
          </motion.div>
        </AnimatePresence>

        {failed ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <p className="mx-auto mt-5 max-w-sm text-[14px] leading-relaxed text-muted" role="alert">
              {state.message} Nothing has been charged.
            </p>
            <button type="button" onClick={onRetry} className="btn btn-solid mt-8 px-10">
              {copy?.retry ?? "Back to checkout"}
            </button>
          </motion.div>
        ) : (
          <ol className="mx-auto mt-10 grid max-w-xs gap-4 text-left" aria-live="polite">
            {stages.map((s, i) => {
              const ticked = i < shown;
              const current = i === shown && !done;
              return (
                <motion.li
                  key={s}
                  className="flex items-center gap-4 text-[14px]"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: ticked || current ? 1 : 0.35, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.25 + i * 0.08, ease: EASE }}
                >
                  <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                    <span className={`absolute inset-0 rounded-full border transition-colors duration-500 ${ticked ? "border-ink bg-ink" : "border-ink/25"}`} />
                    {current && (
                      <motion.span
                        className="absolute inset-0 rounded-full border border-transparent border-t-ink"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                      />
                    )}
                    <svg viewBox="0 0 20 20" className="relative h-3 w-3" aria-hidden>
                      <motion.path
                        d="M5 10.5 8.5 14 15 6.5"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={false}
                        animate={{ pathLength: ticked ? 1 : 0 }}
                        transition={{ duration: 0.4, ease: EASE }}
                      />
                    </svg>
                  </span>
                  <span className={ticked ? "" : current ? "" : "text-muted"}>{s}</span>
                </motion.li>
              );
            })}
          </ol>
        )}

        <motion.div className="mt-12 border-t border-line pt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
          <SupportLine />
        </motion.div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

/** Rings that turn while the order is placed, then close into a seal with a tick. */
function Seal({ done, failed }: { done: boolean; failed: boolean }) {
  return (
    <div className="relative mx-auto h-28 w-28">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute rounded-full border border-ink/15"
          style={{ inset: i * 12 }}
          animate={done || failed ? { opacity: 0, scale: 1.2 } : { opacity: [0.2, 0.7, 0.2], scale: [1, 1.04, 1] }}
          transition={done || failed ? { duration: 0.6 } : { duration: 2.4, delay: i * 0.3, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      <svg viewBox="0 0 112 112" className="absolute inset-0" aria-hidden>
        <motion.circle
          cx="56"
          cy="56"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: 0.18, rotate: 0 }}
          animate={done ? { pathLength: 1, rotate: 0 } : failed ? { pathLength: 0, rotate: 0 } : { pathLength: 0.18, rotate: 360 }}
          transition={done || failed ? { duration: 0.8, ease: EASE } : { rotate: { duration: 1.3, repeat: Infinity, ease: "linear" } }}
          style={{ originX: "50%", originY: "50%" }}
        />
      </svg>
      <motion.span
        className="absolute inset-[30px] flex items-center justify-center rounded-full bg-ink text-paper"
        animate={done ? { scale: [1, 1.12, 1] } : failed ? { scale: 1, backgroundColor: "#8a8a86" } : { scale: [1, 0.94, 1] }}
        transition={done ? { duration: 0.6, ease: EASE } : failed ? { duration: 0.4 } : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <AnimatePresence mode="wait">
          {done ? (
            <motion.svg key="tick" viewBox="0 0 24 24" className="h-7 w-7" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} aria-hidden>
              <motion.path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.15, ease: EASE }} />
            </motion.svg>
          ) : failed ? (
            <motion.span key="x" className="font-serif text-2xl leading-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              !
            </motion.span>
          ) : (
            <motion.svg key="lock" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden>
              <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.span>
    </div>
  );
}
