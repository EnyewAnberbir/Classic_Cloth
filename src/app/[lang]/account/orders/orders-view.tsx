"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState, useTransition } from "react";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";
import { Price } from "@/components/product/price";
import { SupportLine } from "@/components/support/support";
import { lineUsdCents, usdCents } from "@/lib/pricing";
import { OrderPrompts } from "../order-prompts";
import { confirmReceived } from "./actions";
import { asksFor, awaitsConfirmation, isCompleted, needsPayment, statusLabel, type OrderStatus } from "./status";

const EASE = [0.16, 1, 0.3, 1] as const;

export type { OrderStatus };

export type CustomerOrder = {
  id: string;
  number: number;
  status: OrderStatus;
  /** They confirmed it reached them (delivered orders only). */
  received: boolean;
  receivedAt: string | null;
  /** The store marked the payment not received: they are asked to pay again. */
  paymentFailedAt: string | null;
  createdAt: string;
  /** When each step happened: placed, paid, sent, delivered. */
  at: (string | null)[];
  subtotal: number;
  shipping: number;
  total: number;
  pickup: boolean;
  destination: string | null;
  payment: string | null;
  items: {
    id: string;
    name: string;
    color: string;
    size: string;
    quantity: number;
    unit: number;
    slug: string | null;
    image: string | null;
  }[];
};

type Tab = "all" | "progress" | "completed" | "cancelled";

// Delivered stays in progress until the customer confirms it arrived; then it is completed.
const TABS: { key: Tab; label: string; match: (o: CustomerOrder) => boolean }[] = [
  { key: "all", label: "All orders", match: () => true },
  { key: "progress", label: "In progress", match: (o) => o.status === "pending" || o.status === "paid" || o.status === "shipped" || awaitsConfirmation(o) },
  { key: "completed", label: "Completed", match: isCompleted },
  { key: "cancelled", label: "Cancelled", match: (o) => o.status === "cancelled" },
];

const PAYMENT: Record<string, string> = { card: "Card", telebirr: "Telebirr", cbe: "CBE" };

const STEP: Record<OrderStatus, number> = { pending: 0, paid: 1, shipped: 2, fulfilled: 3, cancelled: -1 };

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function OrdersView({ orders }: { orders: CustomerOrder[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [open, setOpen] = useState<string | null>(orders.find((o) => TABS[1].match(o))?.id ?? null);
  // Orders arrive again when the store moves one (see LiveOrders): open the one that
  // moved, so its timeline steps on in view, and say so to screen readers.
  const [seen, setSeen] = useState(orders);
  const [news, setNews] = useState("");
  if (orders !== seen) {
    setSeen(orders);
    const moved = orders.find((o) =>
      seen.some((p) => p.id === o.id && (p.status !== o.status || p.received !== o.received || p.paymentFailedAt !== o.paymentFailedAt)),
    );
    if (moved) {
      setOpen(moved.id);
      setNews(`Order № ${moved.number}: ${statusLabel(moved)}.`);
    }
  }
  const match = TABS.find((t) => t.key === tab)!.match;
  const shown = orders.filter(match);
  // A delivery to confirm, or a payment to make again: asked in a pop-up, one at a time.
  const asks = asksFor(orders.map((o) => ({ ...o, deliveredAt: o.at[3] ?? null, method: o.payment })));

  if (orders.length === 0) {
    return (
      <motion.div
        className="border-b border-line py-24 text-center"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <BagMark />
        <p className="mt-8 font-serif text-5xl">No orders yet.</p>
        <p className="mx-auto mt-4 max-w-sm text-[14px] text-muted">When you place an order, you can follow it here from the atelier to your door.</p>
        <Link href="/showroom" className="btn btn-solid mt-10">
          Enter the showroom
        </Link>
      </motion.div>
    );
  }

  return (
    <div className="mt-10">
      <p className="sr-only" aria-live="polite">
        {news}
      </p>
      <OrderPrompts asks={asks} />
      {/* Tabs */}
      <LayoutGroup>
        <div role="tablist" aria-label="Filter orders" className="flex gap-7 overflow-x-auto border-b border-line" data-lenis-prevent>
          {TABS.map((t) => {
            const count = orders.filter(t.match).length;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={`eyebrow relative shrink-0 whitespace-nowrap pb-4 transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {t.label}
                <span className="ml-2 tabular-nums opacity-60">{count}</span>
                {active && <motion.span layoutId="orders-tab" className="absolute inset-x-0 -bottom-px h-px bg-ink" transition={{ duration: 0.5, ease: EASE }} />}
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <AnimatePresence mode="wait">
        <motion.ul
          key={tab}
          role="tabpanel"
          className="mt-2"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {shown.length === 0 && (
            <li className="border-b border-line py-16 text-center text-[14px] text-muted">
              {tab === "progress" ? "Nothing on its way right now." : tab === "completed" ? "No completed orders yet." : "No cancelled orders."}
            </li>
          )}
          {shown.map((o, i) => (
            <motion.li
              key={o.id}
              className="border-b border-line"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: Math.min(i, 8) * 0.05, ease: EASE }}
            >
              <OrderCard order={o} open={open === o.id} onToggle={() => setOpen(open === o.id ? null : o.id)} />
            </motion.li>
          ))}
        </motion.ul>
      </AnimatePresence>

      <div className="mt-14">
        <SupportLine />
      </div>
    </div>
  );
}

function OrderCard({ order: o, open, onToggle }: { order: CustomerOrder; open: boolean; onToggle: () => void }) {
  const pieces = o.items.reduce((n, i) => n + i.quantity, 0);
  const totalUsd = o.items.reduce((n, i) => n + lineUsdCents(i.unit, i.quantity), 0) + usdCents(o.shipping);
  const cancelled = o.status === "cancelled";

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group grid w-full grid-cols-[1fr_auto] items-center gap-x-6 gap-y-4 py-6 text-left md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto_auto]"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className={`font-serif text-3xl leading-none ${cancelled ? "text-muted line-through decoration-1" : ""}`}>№ {o.number}</span>
            <span className="text-[13px] text-muted">{dateFmt.format(new Date(o.createdAt))}</span>
          </span>
          <span className="mt-3 block text-[13px] text-muted">
            {pieces} {pieces === 1 ? "piece" : "pieces"} · {o.pickup ? "Pickup in store" : "Home delivery"}
          </span>
        </span>

        {/* Thumbnails of what is in it. */}
        <span className="hidden -space-x-3 md:flex">
          {o.items.slice(0, 4).map((i) => (
            <span key={i.id} className="relative h-14 w-11 overflow-hidden border-2 border-paper bg-mist">
              {i.image && <Image src={i.image} alt="" fill sizes="44px" className="photo object-contain" />}
            </span>
          ))}
          {o.items.length > 4 && (
            <span className="relative flex h-14 w-11 items-center justify-center border-2 border-paper bg-mist text-[11px] text-muted">
              +{o.items.length - 4}
            </span>
          )}
        </span>

        <StatusPill order={o} />

        <span className="col-span-2 flex items-center justify-end gap-6 md:col-span-1">
          <Price santim={o.total} usdAmount={totalUsd} stacked />
          <motion.span
            aria-hidden
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line transition-colors group-hover:border-ink"
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </motion.span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="detail"
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <div className="grid gap-10 pb-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-16">
              <div>
                <Timeline status={o.status} pickup={o.pickup} times={o.at} />
                <AskStrip order={o} />
                <ul className="mt-10 divide-y divide-line border-y border-line">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex items-center gap-4 py-4">
                      <span className="relative h-20 w-16 shrink-0 bg-mist">
                        {i.image && <Image src={i.image} alt={i.name} fill sizes="64px" className="photo object-contain" />}
                      </span>
                      <span className="min-w-0 flex-1 text-[13px]">
                        {i.slug ? (
                          <Link href={`/products/${i.slug}`} className="link">
                            {i.name}
                          </Link>
                        ) : (
                          i.name
                        )}{" "}
                        <span className="text-muted">× {i.quantity}</span>
                        <span className="mt-1 block text-[12px] text-muted">
                          {i.color} · {i.size}
                        </span>
                      </span>
                      <Price santim={i.unit * i.quantity} usdAmount={lineUsdCents(i.unit, i.quantity)} stacked className="text-[13px]" />
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="h-fit space-y-4 bg-mist p-6 text-[13px]">
                <div>
                  <dt className="eyebrow text-muted">{o.pickup ? "Collect from" : "Delivering to"}</dt>
                  <dd className="mt-2">{o.pickup ? "The store, with your order number and an ID" : o.destination ?? "—"}</dd>
                </div>
                {o.payment && (
                  <div>
                    <dt className="eyebrow text-muted">Payment</dt>
                    <dd className="mt-2">{PAYMENT[o.payment] ?? o.payment}</dd>
                  </div>
                )}
                <div className="space-y-2 border-t border-line pt-4">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal</dt>
                    <dd>
                      <Price santim={o.subtotal} />
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">{o.pickup ? "Pickup" : "Delivery"}</dt>
                    <dd>{o.shipping ? <Price santim={o.shipping} /> : "Complimentary"}</dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-line pt-3">
                    <dt className="eyebrow">Total</dt>
                    <dd>
                      <Price santim={o.total} usdAmount={totalUsd} stacked className="font-serif text-2xl" usdClassName="font-sans text-[12px] tracking-normal" />
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function StatusPill({ order }: { order: CustomerOrder }) {
  const { status } = order;
  const done = isCompleted(order);
  const unpaid = needsPayment(order);
  const label = statusLabel(order);
  const tone = done
    ? "border-ink bg-ink text-paper"
    : status === "cancelled"
      ? "border-line text-muted"
      : unpaid
        ? "border-[#b42318]/50 text-[#b42318]"
        : "border-ink/30 text-ink";
  // Still moving: the store's turn, or the customer's (confirm it arrived, pay again).
  const live = status === "pending" || status === "paid" || status === "shipped" || awaitsConfirmation(order);
  return (
    <span
      className={`eyebrow inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-3 py-1.5 transition-colors duration-500 md:justify-self-end ${tone}`}
    >
      {live && (
        <span className="relative flex h-1.5 w-1.5">
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${unpaid ? "bg-[#b42318]/50" : "bg-ink/50"}`} />
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${unpaid ? "bg-[#b42318]" : "bg-ink"}`} />
        </span>
      )}
      {done && (
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {/* A new status slides in when the store moves the order. */}
      <motion.span key={label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        {label}
      </motion.span>
    </span>
  );
}

/** Under the timeline: what is asked of the customer, or when they completed the order. */
function AskStrip({ order: o }: { order: CustomerOrder }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const confirm = () => {
    setError(null);
    start(async () => {
      const r = await confirmReceived(o.id).catch(() => ({ ok: false as const, error: "We could not reach the store. Please try again." }));
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  };

  let body: React.ReactNode = null;
  if (needsPayment(o)) {
    body = (
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#b42318]/30 bg-[#b42318]/[0.04] p-5">
        <p className="max-w-sm text-[13px] leading-relaxed">
          <span className="block font-medium text-[#b42318]">Your payment did not go through.</span>
          <span className="text-muted">The store could not find it. Pay again, and we prepare your order as soon as it arrives.</span>
        </p>
        <Link href={`/checkout/pay/${o.number}`} className="btn btn-solid shrink-0">
          Pay again
        </Link>
      </div>
    );
  } else if (awaitsConfirmation(o)) {
    body = (
      <div className="flex flex-wrap items-center justify-between gap-4 bg-mist p-5">
        <p className="max-w-sm text-[13px] leading-relaxed">
          <span className="block font-medium">{o.pickup ? "Collected it?" : "Did it reach you?"}</span>
          <span className="text-muted">Confirm it, and the order is complete.</span>
        </p>
        <button type="button" onClick={confirm} disabled={pending} className="btn btn-solid shrink-0">
          {pending ? "Confirming…" : o.pickup ? "Yes, I collected it" : "Yes, I received it"}
        </button>
        {error && (
          <p role="alert" className="w-full text-[13px]">
            {error}
          </p>
        )}
      </div>
    );
  } else if (isCompleted(o) && o.receivedAt) {
    body = (
      <p className="flex items-center gap-2 text-[13px] text-muted">
        <svg viewBox="0 0 12 12" className="h-3 w-3 text-ink" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Completed · you confirmed it on {dateFmt.format(new Date(o.receivedAt))}.
      </p>
    );
  }

  return (
    // Its own presence: the panel opens without animating its contents.
    <AnimatePresence mode="wait" initial={false}>
      {body && (
        <motion.div
          key={needsPayment(o) ? "pay" : awaitsConfirmation(o) ? "confirm" : "done"}
          className="mt-8"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.5, delay: 0.2, ease: EASE }}
        >
          {body}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Placed → paid → on its way (or ready) → delivered (or collected). */
const stepFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

function Timeline({ status, pickup, times }: { status: OrderStatus; pickup: boolean; times: (string | null)[] }) {
  // On its way, then delivered while in view: the van drives in to the door.
  const [seen, setSeen] = useState(status);
  const [arrived, setArrived] = useState(false);
  if (status !== seen) {
    setSeen(status);
    setArrived(seen === "shipped" && status === "fulfilled");
  }

  if (status === "cancelled") {
    return (
      <p className="border-l border-ink pl-4 text-[14px] text-muted">
        This order was cancelled. If you paid, the money is returned the way it came. Questions? Call us below.
      </p>
    );
  }
  const steps = ["Placed", "Paid", pickup ? "Ready" : "On its way", pickup ? "Collected" : "Delivered"];
  const at = STEP[status];
  return (
    // Room above the rail for the courier's van: the panel around it clips what overflows.
    <ol className="relative grid grid-cols-4 pt-3">
      {/* The rail, filled up to the current step. */}
      <span className="absolute left-[12.5%] right-[12.5%] top-[21px] h-px bg-line" aria-hidden>
        <motion.span
          className="block h-px origin-left bg-ink"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: at / (steps.length - 1) }}
          // Delivered while watching: the line follows the van to the door.
          transition={arrived ? { duration: ARRIVE, ease: DRIVE } : { duration: 1.1, delay: 0.2, ease: EASE }}
        />
      </span>
      {/* Its own presence: the panel opens without animating its contents, which would freeze the van. */}
      <AnimatePresence>
        {!pickup && (status === "shipped" || (arrived && status === "fulfilled")) && <Courier key="courier" arriving={status === "fulfilled"} />}
      </AnimatePresence>
      {steps.map((s, i) => {
        const done = i < at || (i === at && status === "fulfilled");
        const current = i === at && status !== "fulfilled";
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            {/* Keyed on its state: a step the store has just reached pops in afresh. Its own
                presence, still on load, so the pop plays inside a panel that opened without one. */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={done ? "done" : current ? "current" : "todo"}
                className={`relative flex h-[19px] w-[19px] items-center justify-center rounded-full border ${done || current ? "border-ink" : "border-ink/20"} ${done ? "bg-ink" : "bg-paper"}`}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                // The step just left ticks at once; the one just reached pops as the line (or the van) gets there.
                transition={{ duration: 0.5, delay: i === at ? REACH : 0, ease: EASE }}
              >
                {done && (
                  <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 text-paper" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {current && (
                  <>
                    <span className="absolute inset-0 animate-ping rounded-full bg-ink/20" />
                    <span className="h-2 w-2 rounded-full bg-ink" />
                  </>
                )}
              </motion.span>
            </AnimatePresence>
            <span className={`eyebrow mt-3 px-1 !text-[9px] !tracking-[0.16em] sm:!text-[10px] sm:!tracking-[0.32em] ${done || current ? "text-ink" : "text-muted"}`}>{s}</span>
            <span className="mt-1 min-h-4 text-[11px] text-muted">{(done || current) && times[i] ? stepFmt.format(new Date(times[i]!)) : ""}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ───────────── the courier ───────────── */

const DRIVE = [0.45, 0, 0.25, 1] as const;
const ARRIVE = 0.9;
/** When the van (or the line) reaches the next step: it pops in then. */
const REACH = ARRIVE * 0.6;
const LAP = 3.4;

/**
 * The delivery van on the road between "On its way" and "Delivered". It drives the
 * stretch over and over while the order travels; when the order is delivered in view,
 * it drives in to the door and is gone. Parked halfway for reduced motion.
 */
function Courier({ arriving }: { arriving: boolean }) {
  const reduce = usePrefersReducedMotion();
  const parked = reduce && !arriving;
  return (
    // The road: along the rail, from just past one dot to just short of the next.
    <span aria-hidden className="pointer-events-none absolute left-[calc(62.5%+16px)] right-[calc(12.5%+16px)] top-[21px] h-0">
      <motion.span
        className="absolute bottom-0 -ml-3 block sm:-ml-[15px]"
        initial={{ left: "0%", opacity: 0 }}
        animate={
          arriving
            ? // Drives on from wherever it is to the door, then goes in.
              { left: [null, "100%", "100%"], x: [0, 16, 16], opacity: [1, 1, 0], scale: [1, 1, 0.6] }
            : parked
              ? { left: "50%", opacity: 1 }
              : // Pulls away, cruises, slows at the door; fades in and out at the ends.
                { left: ["0%", "14%", "86%", "100%"], opacity: [0, 1, 1, 0] }
        }
        transition={
          arriving
            ? { duration: ARRIVE, ease: DRIVE, times: [0, 0.7, 1] }
            : parked
              ? { duration: 0 }
              : { duration: LAP, times: [0, 0.14, 0.86, 1], ease: ["easeIn", "linear", "easeOut"], repeat: Infinity, repeatDelay: 0.5 }
        }
      >
        <Van moving={!reduce} />
      </motion.span>
    </span>
  );
}

/** A small van in the house's ink: wheels turning, a gentle bounce, a puff behind. */
function Van({ moving }: { moving: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 30 17"
      // Smaller on phones, where the road between two steps is short.
      className="block h-[13.6px] w-6 overflow-visible text-ink sm:h-[17px] sm:w-[30px]"
      animate={moving ? { y: [0, -0.8, 0] } : undefined}
      transition={{ duration: 0.34, repeat: Infinity, ease: "easeInOut" }}
    >
      {moving &&
        [0, 1].map((i) => (
          <motion.circle
            key={i}
            fill="currentColor"
            initial={{ cx: 0, cy: 13, r: 1, opacity: 0 }}
            animate={{ cx: [0, -7], cy: [13, 10.5], r: [1, 2.6], opacity: [0.28, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.45, ease: "easeOut" }}
          />
        ))}
      {/* The cargo box, with a fine stripe */}
      <rect x="1" y="1" width="17" height="11" rx="1.6" fill="currentColor" />
      <rect x="3.2" y="6" width="12.6" height="0.8" fill="var(--color-paper)" opacity="0.55" />
      {/* The cab, its window and headlight */}
      <path d="M18.6 4H24l4.6 4.7V12H18.6z" fill="currentColor" />
      <path d="M20.2 5.4h3.3l3.1 3.2h-6.4z" fill="var(--color-paper)" />
      <rect x="27.4" y="9.4" width="1.4" height="1.1" rx="0.4" fill="var(--color-paper)" />
      <Wheel cx={6.4} moving={moving} />
      <Wheel cx={23.4} moving={moving} />
    </motion.svg>
  );
}

function Wheel({ cx, moving }: { cx: number; moving: boolean }) {
  return (
    <motion.g
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
      animate={moving ? { rotate: 360 } : undefined}
      transition={{ duration: 0.45, repeat: Infinity, ease: "linear" }}
    >
      <circle cx={cx} cy={13.6} r={2.9} fill="currentColor" stroke="var(--color-paper)" strokeWidth={1} />
      <circle cx={cx} cy={13.6} r={0.9} fill="var(--color-paper)" />
      <rect x={cx - 0.3} y={11.4} width={0.6} height={1.2} fill="var(--color-paper)" />
    </motion.g>
  );
}

function BagMark() {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto h-16 w-16" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
      <motion.path d="M14 22h36l-3 32H17z" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }} />
      <motion.path d="M24 26v-8a8 8 0 0 1 16 0v8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.6, ease: EASE }} />
    </svg>
  );
}
