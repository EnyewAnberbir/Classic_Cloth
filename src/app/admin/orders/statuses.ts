export const ORDER_STATUSES = ["pending", "paid", "shipped", "fulfilled", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The steps an order walks through, in order. Cancelled stands outside them. */
export const FLOW = ["pending", "paid", "shipped", "fulfilled"] as const satisfies readonly OrderStatus[];

/** Which moves the dashboard allows: one step forward, one step back (to undo), or cancel. */
export function canMove(from: OrderStatus, to: OrderStatus) {
  if (from === to) return false;
  if (to === "cancelled") return from !== "fulfilled";
  if (from === "cancelled") return to === "pending";
  const a = FLOW.indexOf(from as (typeof FLOW)[number]);
  const b = FLOW.indexOf(to as (typeof FLOW)[number]);
  return Math.abs(a - b) === 1;
}

/** What the team calls each status, for home delivery and for pickup in store. */
export function statusName(s: OrderStatus, pickup: boolean) {
  switch (s) {
    case "pending":
      return "Awaiting payment";
    case "paid":
      return pickup ? "Paid · to prepare" : "Paid · to dispatch";
    case "shipped":
      return pickup ? "Ready for pickup" : "Out for delivery";
    case "fulfilled":
      return pickup ? "Collected" : "Delivered";
    case "cancelled":
      return "Cancelled";
  }
}

/** The one thing to do next, shown in the list and on the order. */
export function nextAction(s: OrderStatus, pickup: boolean) {
  switch (s) {
    case "pending":
      return "Confirm payment";
    case "paid":
      return pickup ? "Prepare for pickup" : "Send for delivery";
    case "shipped":
      return pickup ? "Hand over" : "Confirm delivery";
    default:
      return null;
  }
}

/** What the customer has done since: confirmed a delivery, or been asked to pay again (see orderFlags). */
export type OrderFlags = { received: boolean; paymentFailedAt: string | null };

/** The status as the team reads it, with the customer's part: completed, or waiting on them. */
export function orderLabel(s: OrderStatus, pickup: boolean, f: OrderFlags) {
  if (s === "fulfilled") return f.received ? "Completed" : `${pickup ? "Collected" : "Delivered"} · awaiting customer`;
  if (s === "pending" && f.paymentFailedAt) return "Not paid · asked to pay again";
  return statusName(s, pickup);
}

/** The badge colour for orderLabel. */
export function orderTone(s: OrderStatus, f: OrderFlags) {
  if (s === "fulfilled" && !f.received) return "delivered";
  if (s === "pending" && f.paymentFailedAt) return "low";
  return s;
}

/** When the next move is the customer's, not the team's. */
export function waitingOn(s: OrderStatus, f: OrderFlags) {
  if (s === "fulfilled" && !f.received) return "Customer to confirm";
  if (s === "pending" && f.paymentFailedAt) return "Customer to pay again";
  return null;
}
