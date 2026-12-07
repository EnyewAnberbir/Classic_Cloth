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
