"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import { Price } from "@/components/product/price";
import { SupportLine } from "@/components/support/support";
import { lineUsdCents, usdCents } from "@/lib/pricing";

const EASE = [0.16, 1, 0.3, 1] as const;

export type OrderStatus = "pending" | "paid" | "shipped" | "fulfilled" | "cancelled";

export type CustomerOrder = {
  id: string;
  number: number;
  status: OrderStatus;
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

const TABS: { key: Tab; label: string; match: (s: OrderStatus) => boolean }[] = [
  { key: "all", label: "All orders", match: () => true },
  { key: "progress", label: "In progress", match: (s) => s === "pending" || s === "paid" || s === "shipped" },
  { key: "completed", label: "Completed", match: (s) => s === "fulfilled" },
  { key: "cancelled", label: "Cancelled", match: (s) => s === "cancelled" },
];

const PAYMENT: Record<string, string> = { card: "Card", telebirr: "Telebirr", cbe: "CBE" };

/** What the customer reads for each status. */
function statusLabel(s: OrderStatus, pickup: boolean) {
  switch (s) {
    case "pending":
      return "Awaiting payment";
    case "paid":
      return "Being prepared";
    case "shipped":
      return pickup ? "Ready for pickup" : "On its way";
    case "fulfilled":
      return pickup ? "Collected" : "Delivered";
    case "cancelled":
      return "Cancelled";
  }
}

const STEP: Record<OrderStatus, number> = { pending: 0, paid: 1, shipped: 2, fulfilled: 3, cancelled: -1 };

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function OrdersView({ orders }: { orders: CustomerOrder[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [open, setOpen] = useState<string | null>(orders.find((o) => TABS[1].match(o.status))?.id ?? null);
  const match = TABS.find((t) => t.key === tab)!.match;
  const shown = orders.filter((o) => match(o.status));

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
      {/* Tabs */}
      <LayoutGroup>
        <div role="tablist" aria-label="Filter orders" className="flex gap-7 overflow-x-auto border-b border-line" data-lenis-prevent>
          {TABS.map((t) => {
            const count = orders.filter((o) => t.match(o.status)).length;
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

        <StatusPill status={o.status} pickup={o.pickup} />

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

function StatusPill({ status, pickup }: { status: OrderStatus; pickup: boolean }) {
  const tone =
    status === "fulfilled"
      ? "border-ink bg-ink text-paper"
      : status === "cancelled"
        ? "border-line text-muted"
        : "border-ink/30 text-ink";
  const live = status === "pending" || status === "paid" || status === "shipped";
  return (
    <span className={`eyebrow inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-3 py-1.5 md:justify-self-end ${tone}`}>
      {live && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink/50" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-ink" />
        </span>
      )}
      {status === "fulfilled" && (
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {statusLabel(status, pickup)}
    </span>
  );
}

/** Placed → paid → on its way (or ready) → delivered (or collected). */
const stepFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

function Timeline({ status, pickup, times }: { status: OrderStatus; pickup: boolean; times: (string | null)[] }) {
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
    <ol className="relative grid grid-cols-4">
      {/* The rail, filled up to the current step. */}
      <span className="absolute left-[12.5%] right-[12.5%] top-[9px] h-px bg-line" aria-hidden>
        <motion.span
          className="block h-px origin-left bg-ink"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: at / (steps.length - 1) }}
          transition={{ duration: 1.1, delay: 0.2, ease: EASE }}
        />
      </span>
      {steps.map((s, i) => {
        const done = i < at || (i === at && status === "fulfilled");
        const current = i === at && status !== "fulfilled";
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            <motion.span
              className={`relative flex h-[19px] w-[19px] items-center justify-center rounded-full border ${done || current ? "border-ink" : "border-ink/20"} ${done ? "bg-ink" : "bg-paper"}`}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.25 + i * 0.12, ease: EASE }}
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
            <span className={`eyebrow mt-3 px-1 !text-[9px] !tracking-[0.16em] sm:!text-[10px] sm:!tracking-[0.32em] ${done || current ? "text-ink" : "text-muted"}`}>{s}</span>
            <span className="mt-1 min-h-4 text-[11px] text-muted">{(done || current) && times[i] ? stepFmt.format(new Date(times[i]!)) : ""}</span>
          </li>
        );
      })}
    </ol>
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
