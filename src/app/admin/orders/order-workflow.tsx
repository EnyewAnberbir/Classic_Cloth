"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Status, useAction } from "../_components/client";
import { moveOrder } from "./actions";
import { FLOW, type OrderStatus } from "./statuses";

const EASE = [0.16, 1, 0.3, 1] as const;

export type WorkflowProps = {
  id: string;
  status: OrderStatus;
  pickup: boolean;
  /** ISO times of each step, when known. */
  at: { placed: string; paid?: string | null; shipped?: string | null; fulfilled?: string | null; cancelled?: string | null };
  /** What to look for to confirm the payment. */
  payment: { method: string | null; title: string; detail: string[]; due: string };
  customer: { name: string; phone?: string };
  destination?: { address: string; mapUrl?: string };
};

const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;

/** The order's path, and the one action that moves it on. */
export function OrderWorkflow(props: WorkflowProps) {
  const { id, status, pickup, at } = props;
  const { pending, status: result, run } = useAction();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancelled = status === "cancelled";
  const step = cancelled ? -1 : FLOW.indexOf(status as (typeof FLOW)[number]);

  const labels = ["Placed", "Paid", pickup ? "Ready for pickup" : "Out for delivery", pickup ? "Collected" : "Delivered"];
  const times = [at.placed, at.paid, at.shipped, at.fulfilled];

  const move = (to: OrderStatus) => {
    setConfirmCancel(false);
    run(() => moveOrder(id, status, to));
  };

  return (
    <section className="a-card overflow-hidden">
      {/* The path */}
      <div className="border-b border-line px-5 pb-6 pt-6 md:px-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[15px] font-medium">Order progress</h2>
          <p className="text-[12px] text-muted">
            {pickup ? "Pickup in store" : "Home delivery"} · the customer sees every step on “My orders”.
          </p>
        </div>
        <ol className="relative grid grid-cols-4">
          <span className="absolute left-[12.5%] right-[12.5%] top-[13px] h-[2px] bg-line" aria-hidden>
            <motion.span
              className={`block h-full origin-left ${cancelled ? "bg-ink/25" : "bg-ink"}`}
              initial={false}
              animate={{ scaleX: cancelled ? 0 : step / (FLOW.length - 1) }}
              transition={{ duration: 0.9, ease: EASE }}
            />
          </span>
          {labels.map((label, i) => {
            const done = !cancelled && (i < step || (i === step && status === "fulfilled"));
            const current = !cancelled && i === step && status !== "fulfilled";
            return (
              <li key={label} className="relative flex flex-col items-center text-center">
                <motion.span
                  className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                    done ? "border-ink bg-ink text-paper" : current ? "border-ink bg-paper" : "border-line bg-paper"
                  }`}
                  initial={false}
                  animate={{ scale: current ? 1.08 : 1 }}
                  transition={{ duration: 0.4, ease: EASE }}
                >
                  {done ? (
                    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                      <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : current ? (
                    <>
                      <span className="absolute inset-0 animate-ping rounded-full bg-ink/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-ink" />
                    </>
                  ) : (
                    <span className="text-[11px] tabular-nums text-muted">{i + 1}</span>
                  )}
                </motion.span>
                <span className={`mt-3 text-[12px] font-medium ${done || current ? "text-ink" : "text-muted"}`}>{label}</span>
                <span className="mt-0.5 min-h-4 text-[11px] text-muted">{done || current ? when(times[i]) : ""}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* The step at hand */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={status}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {status === "pending" && (
            <Stage
              eyebrow="Step 1 of 3"
              title="Confirm the payment"
              text="Check that the money has arrived before anything leaves the store."
              confirm={`I have checked: ${props.payment.due} has arrived.`}
              action="Mark as paid"
              pending={pending}
              onAction={() => move("paid")}
            >
              <Facts
                rows={[
                  ["Method", props.payment.title],
                  ...props.payment.detail.map((d) => ["", d] as [string, string]),
                  ["Amount due", props.payment.due],
                  ["Customer", props.customer.name],
                ]}
              />
              <p className="mt-4 text-[12px] leading-relaxed text-muted">{howToCheck(props.payment.method)}</p>
            </Stage>
          )}

          {status === "paid" && (
            <Stage
              eyebrow="Step 2 of 3"
              title={pickup ? "Prepare it for pickup" : "Send it for delivery"}
              text={
                pickup
                  ? "Pack the pieces and set them aside at the counter. Then tell the customer it is ready."
                  : "Pack the pieces, hand them to the courier with the address and phone below, then mark it sent."
              }
              confirm={pickup ? "Packed and set aside at the counter." : "Packed, checked and handed to the courier."}
              action={pickup ? "Ready for pickup" : "Order to delivery"}
              pending={pending}
              onAction={() => move("shipped")}
              onBack={() => move("pending")}
              backLabel="Payment not received after all"
            >
              <Facts
                rows={[
                  [pickup ? "Collected by" : "Deliver to", props.customer.name],
                  ...(props.customer.phone ? [["Phone", props.customer.phone] as [string, string]] : []),
                  ...(!pickup && props.destination ? [["Address", props.destination.address] as [string, string]] : []),
                ]}
                links={[
                  ...(props.customer.phone ? [{ href: `tel:${props.customer.phone}`, label: "Call the customer" }] : []),
                  ...(!pickup && props.destination?.mapUrl ? [{ href: props.destination.mapUrl, label: "Open the pinned location ↗" }] : []),
                ]}
              />
            </Stage>
          )}

          {status === "shipped" && (
            <Stage
              eyebrow="Step 3 of 3"
              title={pickup ? "Waiting for the customer" : "Out for delivery"}
              text={
                pickup
                  ? "When the customer has collected the order (check the order number and an ID), close it."
                  : "When the courier confirms the customer has received it, close the order."
              }
              confirm={pickup ? "The customer has collected it." : "The courier confirmed it was delivered."}
              action={pickup ? "Mark as collected" : "Mark as delivered"}
              pending={pending}
              onAction={() => move("fulfilled")}
              onBack={() => move("paid")}
              backLabel={pickup ? "Not ready after all" : "Back from the courier"}
            >
              <Facts
                rows={[
                  [pickup ? "Ready since" : "Sent", when(at.shipped) ?? "—"],
                  ...(props.customer.phone ? [["Phone", props.customer.phone] as [string, string]] : []),
                ]}
                links={props.customer.phone ? [{ href: `tel:${props.customer.phone}`, label: "Call the customer" }] : []}
              />
            </Stage>
          )}

          {status === "fulfilled" && (
            <Final
              title={pickup ? "Collected. All done." : "Delivered. All done."}
              text={`Completed ${when(at.fulfilled) ?? ""}. The customer sees this order under “Completed”.`}
              onBack={() => move("shipped")}
              backLabel={pickup ? "Not collected after all" : "Not delivered after all"}
              pending={pending}
            />
          )}

          {status === "cancelled" && (
            <Final
              cancelled
              title="Cancelled"
              text={`Cancelled ${when(at.cancelled) ?? ""}. If the customer paid, return the money the way it came.`}
              onBack={() => move("pending")}
              backLabel="Reopen the order"
              pending={pending}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Cancel, kept apart from the main action. */}
      {status !== "fulfilled" && status !== "cancelled" && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-5 py-4 md:px-8">
          <AnimatePresence mode="wait" initial={false}>
            {confirmCancel ? (
              <motion.div key="sure" className="flex items-center gap-3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                <span className="text-[12px] text-muted">Cancel this order for the customer?</span>
                <button type="button" className="a-btn a-btn-ghost" onClick={() => setConfirmCancel(false)} disabled={pending}>
                  Keep it
                </button>
                <button type="button" className="a-btn a-btn-danger" onClick={() => move("cancelled")} disabled={pending}>
                  Yes, cancel
                </button>
              </motion.div>
            ) : (
              <motion.button
                key="ask"
                type="button"
                className="text-[12px] text-muted underline-offset-4 hover:text-[#b42318] hover:underline"
                onClick={() => setConfirmCancel(true)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Cancel order
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}

      {result && (
        <div className="border-t border-line px-5 py-3 md:px-8">
          <Status status={result} />
        </div>
      )}
    </section>
  );
}

function howToCheck(method: string | null) {
  switch (method) {
    case "telebirr":
      return "Open the Telebirr merchant portal and look for a payment of this amount from the phone number above.";
    case "cbe":
      return "Check the CBE account statement (or CBE Birr) for this amount and the reference or phone number above.";
    case "card":
      return "Check the card payment in the Stripe dashboard. Cards are charged in US dollars.";
    default:
      return "Check that the amount has reached the store's account.";
  }
}

/* ───────────────────────── pieces ───────────────────────── */

function Stage({
  eyebrow,
  title,
  text,
  confirm,
  action,
  pending,
  onAction,
  onBack,
  backLabel,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  confirm: string;
  action: string;
  pending: boolean;
  onAction: () => void;
  onBack?: () => void;
  backLabel?: string;
  children: React.ReactNode;
}) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="grid gap-8 px-5 py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:px-8">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{eyebrow}</p>
        <h3 className="mt-2 font-serif text-[clamp(1.9rem,3vw,2.6rem)] leading-none tracking-[-0.01em]">{title}</h3>
        <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted">{text}</p>

        <label className="mt-6 flex cursor-pointer items-start gap-3 text-[13px]">
          <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="peer absolute inset-0 cursor-pointer appearance-none border border-ink/30 bg-paper transition-colors checked:border-ink checked:bg-ink"
            />
            <svg viewBox="0 0 12 12" className="pointer-events-none relative h-3 w-3 text-paper opacity-0 transition-opacity peer-checked:opacity-100" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          {confirm}
        </label>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <motion.button
            type="button"
            onClick={onAction}
            disabled={!checked || pending}
            className="a-btn a-btn-solid relative overflow-hidden px-6 py-3 disabled:cursor-not-allowed"
            whileTap={checked && !pending ? { scale: 0.97 } : undefined}
          >
            {pending && (
              <motion.span
                aria-hidden
                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-paper/25 to-transparent"
                initial={{ x: "-100%" }}
                animate={{ x: "300%" }}
                transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
            <span className="relative">{pending ? "Saving…" : `${action} →`}</span>
          </motion.button>
          {onBack && (
            <button type="button" onClick={onBack} disabled={pending} className="text-[12px] text-muted underline-offset-4 hover:text-ink hover:underline">
              {backLabel}
            </button>
          )}
        </div>
      </div>
      <div className="bg-mist p-5 md:p-6">{children}</div>
    </div>
  );
}

function Facts({ rows, links = [] }: { rows: [string, string][]; links?: { href: string; label: string }[] }) {
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[13px]">
        {rows.map(([k, v], i) => (
          <div key={i} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-4">
          {links.map((l) => (
            <a key={l.href} href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="text-[13px] underline underline-offset-4">
              {l.label}
            </a>
          ))}
        </div>
      )}
    </>
  );
}

function Final({
  title,
  text,
  onBack,
  backLabel,
  pending,
  cancelled = false,
}: {
  title: string;
  text: string;
  onBack: () => void;
  backLabel: string;
  pending: boolean;
  cancelled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-6 px-5 py-8 md:px-8">
      <motion.span
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${cancelled ? "bg-mist text-muted" : "bg-ink text-paper"}`}
        initial={{ scale: 0.5, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {cancelled ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <motion.path d="M5 12.5 10 17.5 19 7" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.3, ease: EASE }} />
          </svg>
        )}
      </motion.span>
      <div className="min-w-0 flex-1">
        <h3 className="font-serif text-[clamp(1.9rem,3vw,2.6rem)] leading-none">{title}</h3>
        <p className="mt-2 text-[13px] text-muted">{text}</p>
      </div>
      <button type="button" onClick={onBack} disabled={pending} className="text-[12px] text-muted underline-offset-4 hover:text-ink hover:underline">
        {backLabel}
      </button>
    </div>
  );
}
