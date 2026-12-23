"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { SupportLine } from "@/components/support/support";
import { confirmReceived } from "./orders/actions";
import type { OrderAsk } from "./orders/status";

const EASE = [0.16, 1, 0.3, 1] as const;
/** A beat before asking: on a live update, the van reaches the door first. */
const DELAY = 1200;
const PUT_OFF = "ethio-classic-asked";
const METHOD: Record<string, string> = { card: "card", telebirr: "Telebirr", cbe: "CBE" };
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });

/** Questions put off with "Not yet" or "Later" stay away for the visit, until the store asks again. */
function putOff(key: string) {
  try {
    return (JSON.parse(sessionStorage.getItem(PUT_OFF) ?? "[]") as string[]).includes(key);
  } catch {
    return false;
  }
}
function rememberPutOff(key: string) {
  try {
    const keys = JSON.parse(sessionStorage.getItem(PUT_OFF) ?? "[]") as string[];
    sessionStorage.setItem(PUT_OFF, JSON.stringify([...keys.filter((k) => k !== key), key].slice(-30)));
  } catch {
    // Private mode: it asks again next time.
  }
}

type Phase = "ask" | "later" | "done";

/**
 * Asks about the customer's orders, one at a time: "Did you receive it?" once the
 * store marks an order delivered (their yes completes it), and "Pay again" once the
 * store finds a payment did not arrive.
 */
export function OrderPrompts({ asks }: { asks: OrderAsk[] }) {
  const router = useRouter();
  const [closed, setClosed] = useState<string[]>([]);
  const [shown, setShown] = useState<OrderAsk | null>(null);
  const [phase, setPhase] = useState<Phase>("ask");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const next = asks.find((a) => !closed.includes(a.key)) ?? null;
  const nextKey = next?.key ?? null;

  // The store took it back meanwhile (not delivered after all, paid after all): stop asking.
  if (shown && phase === "ask" && !pending && !asks.some((a) => a.key === shown.key)) {
    setShown(null);
  }

  const reveal = useEffectEvent(() => {
    if (!next) return;
    if (putOff(next.key)) setClosed((c) => [...c, next.key]);
    else setShown(next);
  });
  useEffect(() => {
    if (!nextKey || shown) return;
    const t = setTimeout(reveal, DELAY);
    return () => clearTimeout(t);
  }, [nextKey, shown]);

  const close = (later: boolean) => {
    if (!shown) return;
    if (later) rememberPutOff(shown.key);
    setClosed((c) => [...c, shown.key]);
    setShown(null);
    setPhase("ask");
    setError(null);
  };

  // Thanked: leave on its own after a moment.
  const leave = useEffectEvent(() => close(false));
  useEffect(() => {
    if (phase !== "done") return;
    const t = setTimeout(leave, 2600);
    return () => clearTimeout(t);
  }, [phase]);

  const yes = () => {
    if (!shown) return;
    const id = shown.id;
    setError(null);
    start(async () => {
      const r = await confirmReceived(id).catch(() => ({ ok: false as const, error: "We could not reach the store. Please try again." }));
      if (!r.ok) return setError(r.error);
      setPhase("done");
      router.refresh();
    });
  };

  return (
    <AnimatePresence>
      {shown && (
        <Dialog key={shown.key} step={phase} onDismiss={() => close(phase !== "done")}>
          {(ids) =>
            shown.kind === "confirm" ? (
              <ConfirmBody
                ask={shown}
                phase={phase}
                ids={ids}
                pending={pending}
                error={error}
                onYes={yes}
                onNotYet={() => {
                  setError(null);
                  setPhase("later");
                }}
                onClose={() => close(phase === "later")}
              />
            ) : (
              <PayBody ask={shown} ids={ids} onLater={() => close(true)} />
            )
          }
        </Dialog>
      )}
    </AnimatePresence>
  );
}

/* ───────────── the dialog ───────────── */

type Ids = { title: string; text: string };

function Dialog({ step, onDismiss, children }: { step: string; onDismiss: () => void; children: (ids: Ids) => React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const base = useId();
  const ids = { title: `${base}-title`, text: `${base}-text` };
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    // Tab stays inside; Escape puts it off.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return dismiss();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  // The main answer takes the focus, again at each step (its buttons change).
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
  }, [step]);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      data-lenis-prevent
    >
      <div className="absolute inset-0 bg-ink/45 backdrop-blur-[3px]" onClick={onDismiss} aria-hidden />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ids.title}
        aria-describedby={ids.text}
        className="relative w-full max-w-md overflow-hidden bg-paper px-6 pb-7 pt-9 text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] sm:px-10 sm:pb-9 sm:pt-11"
        initial={{ y: 40, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.55, ease: EASE }}
      >
        {children(ids)}
      </motion.div>
    </motion.div>,
    document.body,
  );
}

function ConfirmBody({
  ask,
  phase,
  ids,
  pending,
  error,
  onYes,
  onNotYet,
  onClose,
}: {
  ask: OrderAsk;
  phase: Phase;
  ids: Ids;
  pending: boolean;
  error: string | null;
  onYes: () => void;
  onNotYet: () => void;
  onClose: () => void;
}) {
  const done = phase === "done";
  const verb = ask.pickup ? "collected" : "delivered";
  return (
    <>
      <Parcel done={done} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={phase} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE }}>
          <p className="eyebrow mt-8 text-muted">
            Order № {ask.number}
            {phase === "ask" && ask.since ? ` · ${ask.pickup ? "Collected" : "Delivered"} ${dayFmt.format(new Date(ask.since))}` : ""}
          </p>
          <h2 id={ids.title} className="mt-3 font-serif text-[clamp(2.2rem,8vw,3rem)] leading-[0.95] tracking-[-0.02em]">
            {done ? "Thank you." : phase === "later" ? "We will keep an eye on it." : ask.pickup ? "Did you collect it?" : "Did you receive it?"}
          </h2>
          <p id={ids.text} className="mx-auto mt-4 max-w-xs text-[14px] leading-relaxed text-muted">
            {done
              ? "Your order is complete. We hope you love every piece."
              : phase === "later"
                ? `We will ask again next time. If it has not reached you, call us and we will find it.`
                : `The store has marked your order as ${verb}. Tell us it reached you, and we will complete it.`}
          </p>
        </motion.div>
      </AnimatePresence>

      {error && (
        <p role="alert" className="mx-auto mt-5 max-w-xs border-l border-ink pl-3 text-left text-[13px]">
          {error}
        </p>
      )}

      {phase === "ask" ? (
        <div className="mt-8 grid gap-3">
          <button type="button" data-autofocus onClick={onYes} disabled={pending} className="btn btn-solid w-full">
            {pending ? "Confirming…" : ask.pickup ? "Yes, I collected it" : "Yes, I received it"}
          </button>
          <button type="button" onClick={onNotYet} disabled={pending} className="btn btn-outline w-full">
            Not yet
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5">
          {phase === "later" && <SupportLine />}
          <button type="button" data-autofocus onClick={onClose} className={`btn w-full ${done ? "btn-outline" : "btn-solid"}`}>
            Close
          </button>
        </div>
      )}
    </>
  );
}

function PayBody({ ask, ids, onLater }: { ask: OrderAsk; ids: Ids; onLater: () => void }) {
  const method = ask.method ? METHOD[ask.method] ?? ask.method : null;
  return (
    <>
      <CardMark />
      <p className="eyebrow mt-8 text-[#b42318]">Order № {ask.number} · Payment not received</p>
      <h2 id={ids.title} className="mt-3 font-serif text-[clamp(2.2rem,8vw,3rem)] leading-[0.95] tracking-[-0.02em]">
        Your payment did not go through.
      </h2>
      <p id={ids.text} className="mx-auto mt-4 max-w-xs text-[14px] leading-relaxed text-muted">
        The store could not find {method ? `your ${method} payment` : "your payment"} for this order. Please pay again: we prepare it as soon as the money arrives.
      </p>
      <div className="mt-8 grid gap-3">
        <Link href={`/checkout/pay/${ask.number}`} data-autofocus className="btn btn-solid w-full">
          Pay again
        </Link>
        <button type="button" onClick={onLater} className="btn btn-outline w-full">
          Later
        </button>
      </div>
    </>
  );
}

/* ───────────── marks ───────────── */

/** A parcel at the door. On "yes" a seal with a tick closes over its corner. */
function Parcel({ done }: { done: boolean }) {
  return (
    <div className="relative mx-auto h-24 w-24">
      <motion.svg
        viewBox="0 0 64 64"
        className="h-full w-full text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden
        animate={done ? { y: 0 } : { y: [0, -2, 0] }}
        transition={done ? { duration: 0.3 } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d="M10 22 32 12l22 10v22L32 54 10 44Z" />
        <path d="M10 22l22 10 22-10M32 32v22" />
        <path d="m21 17 22 10v8" />
        <path d="M14 47h-6M58 47h-6" opacity="0.35" />
      </motion.svg>
      <motion.span
        className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper"
        initial={false}
        animate={done ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <motion.path
            d="M5 12.5 10 17.5 19 7"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: done ? 1 : 0 }}
            transition={{ duration: 0.5, delay: done ? 0.25 : 0, ease: EASE }}
          />
        </svg>
      </motion.span>
      {done && (
        <motion.span
          className="absolute -bottom-1 -right-1 h-10 w-10 rounded-full border border-ink"
          initial={{ scale: 1, opacity: 0.6 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          aria-hidden
        />
      )}
    </div>
  );
}

/** A card with a warning mark that pulses. */
function CardMark() {
  return (
    <div className="relative mx-auto h-24 w-24">
      <motion.svg
        viewBox="0 0 64 64"
        className="h-full w-full text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        aria-hidden
        initial={{ rotate: -8, y: 6, opacity: 0 }}
        animate={{ rotate: [-8, 3, -2, 0], y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <rect x="8" y="17" width="44" height="30" rx="3.5" />
        <path d="M8 25h44" strokeWidth="4" opacity="0.9" />
        <path d="M14 39h12M14 35h7" opacity="0.5" />
      </motion.svg>
      <span className="absolute -right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#b42318] font-serif text-[18px] leading-none text-paper">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#b42318]/40" aria-hidden />
        <span className="relative">!</span>
      </span>
    </div>
  );
}
