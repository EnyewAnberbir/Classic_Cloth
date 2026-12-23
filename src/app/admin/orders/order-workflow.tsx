"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Status, useAction } from "../_components/client";
import { completeOrder, markNotPaid, moveOrder } from "./actions";
import { FLOW, type OrderStatus } from "./statuses";

const EASE = [0.16, 1, 0.3, 1] as const;

export type WorkflowProps = {
  id: string;
  status: OrderStatus;
  pickup: boolean;
  /** ISO times of each step, when known. */
  at: {
    placed: string;
    paid?: string | null;
    shipped?: string | null;
    fulfilled?: string | null;
    cancelled?: string | null;
    /** The customer confirmed it reached them. */
    received?: string | null;
    /** The store marked the payment not received; the customer is asked to pay again. */
    paymentFailed?: string | null;
  };
  /** Whether the customer has confirmed (always so before the confirmation migration). */
  received: boolean;
  /** A guest order: no account to be asked from. */
  guest: boolean;
  /** What to look for to confirm the payment. `resubmitted`: when the customer paid again. */
  payment: { method: string | null; title: string; detail: string[]; due: string; resubmitted?: string | null };
  customer: { name: string; phone?: string };
  destination?: { address: string; mapUrl?: string };
};

const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;

/** The order's path, and the one action that moves it on. */
export function OrderWorkflow(props: WorkflowProps) {
  const { id, status, pickup, at, received } = props;
  const { pending, status: result, run } = useAction();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancelled = status === "cancelled";
  // Delivered, then completed once the customer confirms it reached them.
  const completed = status === "fulfilled" && received;
  const step = cancelled ? -1 : status === "fulfilled" ? 4 : FLOW.indexOf(status as (typeof FLOW)[number]);
  const failed = status === "pending" && !!at.paymentFailed;

  const labels = ["Placed", "Paid", pickup ? "Ready for pickup" : "Out for delivery", pickup ? "Collected" : "Delivered", "Completed"];
  const times = [at.placed, at.paid, at.shipped, at.fulfilled, at.received];

  const move = (to: OrderStatus) => {
    setConfirmCancel(false);
    run(() => moveOrder(id, status, to));
  };
  const notPaid = () => {
    setConfirmCancel(false);
    run(() => markNotPaid(id, status));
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
        <ol className="relative grid grid-cols-5">
          <span className="absolute left-[10%] right-[10%] top-[13px] h-[2px] bg-line" aria-hidden>
            <motion.span
              className={`block h-full origin-left ${cancelled ? "bg-ink/25" : "bg-ink"}`}
              initial={false}
              animate={{ scaleX: cancelled ? 0 : step / (labels.length - 1) }}
              transition={{ duration: 0.9, ease: EASE }}
            />
          </span>
          {labels.map((label, i) => {
            const done = !cancelled && (i < step || (i === step && completed));
            const current = !cancelled && i === step && !completed;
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
                <span className={`mt-3 px-1 text-[11px] font-medium sm:text-[12px] ${done || current ? "text-ink" : "text-muted"}`}>{label}</span>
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
              key={failed ? "failed" : "check"}
              eyebrow={failed ? "Step 1 of 3 · not paid" : "Step 1 of 3"}
              title={failed ? "Waiting for the customer to pay again" : "Confirm the payment"}
              text={
                failed
                  ? props.guest
                    ? `Marked not paid ${when(at.paymentFailed) ?? ""}. This was a guest order: call the customer to arrange payment. If the money turns up after all, confirm it below.`
                    : `Marked not paid ${when(at.paymentFailed) ?? ""}. The customer has been asked to pay again: their new payment shows here as soon as they send it. If the money turns up after all, confirm it below.`
                  : props.payment.resubmitted
                    ? `The customer paid again ${when(props.payment.resubmitted) ?? ""}. Check that the money has arrived before anything leaves the store.`
                    : "Check that the money has arrived before anything leaves the store."
              }
              confirm={`I have checked: ${props.payment.due} has arrived.`}
              action="Mark as paid"
              pending={pending}
              onAction={() => move("paid")}
              extra={failed ? null : <NotPaid pending={pending} onConfirm={notPaid} />}
            >
              {props.payment.resubmitted && !failed && (
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#7aa7d6] bg-[#eef5fd] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#123e6b]">
                  Paid again · new details
                </p>
              )}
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
              extra={<NotPaid pending={pending} onConfirm={notPaid} label="Payment not received after all" />}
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

          {/* Its own presence: the customer's "yes" arrives live, and the seal should close in view. */}
          {status === "fulfilled" && (
            <AnimatePresence mode="wait" initial={false}>
              {completed ? (
                <Final
                  key="completed"
                  title="Completed. All done."
                  text={
                    at.received
                      ? `${pickup ? "Collected" : "Delivered"} ${when(at.fulfilled) ?? ""}; ${props.guest ? "completed" : "the customer confirmed they received it"} ${when(at.received) ?? ""}. They see it under “Completed”.`
                      : `${pickup ? "Collected" : "Delivered"} ${when(at.fulfilled) ?? ""}. The customer sees this order under “Completed”.`
                  }
                  onBack={() => move("shipped")}
                  backLabel={pickup ? "Not collected after all" : "Not delivered after all"}
                  pending={pending}
                />
              ) : (
                <Final
                  key="waiting"
                  waiting
                  title="Waiting for the customer"
                  text={`${pickup ? "Collected" : "Delivered"} ${when(at.fulfilled) ?? ""}. The customer is asked on “My orders” whether it reached them; their “yes” completes the order.`}
                  onBack={() => move("shipped")}
                  backLabel={pickup ? "Not collected after all" : "Not delivered after all"}
                  pending={pending}
                  extra={
                    <button type="button" onClick={() => run(() => completeOrder(id))} disabled={pending} className="text-[12px] text-muted underline-offset-4 hover:text-ink hover:underline">
                      They confirmed another way: complete it
                    </button>
                  }
                />
              )}
            </AnimatePresence>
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
  extra,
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
  /** Another action beside the main one, such as NotPaid. */
  extra?: React.ReactNode;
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
          {extra}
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
  waiting = false,
  extra,
}: {
  title: string;
  text: string;
  onBack: () => void;
  backLabel: string;
  pending: boolean;
  cancelled?: boolean;
  /** Done on our side, waiting on the customer: an open ring with a clock. */
  waiting?: boolean;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-6 px-5 py-8 md:px-8">
      <motion.span
        className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${cancelled ? "bg-mist text-muted" : waiting ? "border-2 border-ink text-ink" : "bg-ink text-paper"}`}
        initial={{ scale: 0.5, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {cancelled ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        ) : waiting ? (
          <>
            <span className="absolute inset-0 animate-ping rounded-full border border-ink/20" aria-hidden />
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <circle cx="12" cy="12" r="8" />
              <motion.path
                d="M12 7.5V12l3 2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transformOrigin: "12px 12px" }}
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              />
            </svg>
          </>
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
      <div className="flex flex-col items-start gap-2 sm:items-end">
        {extra}
        <button type="button" onClick={onBack} disabled={pending} className="text-[12px] text-muted underline-offset-4 hover:text-ink hover:underline">
          {backLabel}
        </button>
      </div>
    </div>
  );
}

/** "Not paid": asks once, then sends the order back to the customer to pay again. */
function NotPaid({ pending, onConfirm, label = "Not paid" }: { pending: boolean; onConfirm: () => void; label?: string }) {
  const [sure, setSure] = useState(false);
  return (
    <AnimatePresence mode="wait" initial={false}>
      {sure ? (
        <motion.span key="sure" className="flex flex-wrap items-center gap-3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
          <span className="text-[12px] text-muted">The money has not arrived? The customer will be asked to pay again.</span>
          <button type="button" className="a-btn a-btn-ghost" onClick={() => setSure(false)} disabled={pending}>
            Keep it
          </button>
          <button type="button" className="a-btn a-btn-danger" onClick={onConfirm} disabled={pending}>
            {pending ? "Saving…" : "Yes, not paid"}
          </button>
        </motion.span>
      ) : (
        <motion.button
          key="ask"
          type="button"
          onClick={() => setSure(true)}
          disabled={pending}
          className="a-btn a-btn-ghost border-[#e5a29b] text-[#8a1c12] hover:border-[#8a1c12]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {label}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
