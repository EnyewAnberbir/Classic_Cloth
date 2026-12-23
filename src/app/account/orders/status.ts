/** Order states as the customer reads them, shared by "My orders" and the account page. */

export type OrderStatus = "pending" | "paid" | "shipped" | "fulfilled" | "cancelled";

export type OrderState = {
  status: OrderStatus;
  pickup: boolean;
  /** They confirmed it reached them. */
  received: boolean;
  /** The store could not find the payment: they are asked to pay again. */
  paymentFailedAt: string | null;
};

/** Delivered and confirmed: done. */
export const isCompleted = (o: OrderState) => o.status === "fulfilled" && o.received;

/** Delivered, waiting for the customer to say it arrived. */
export const awaitsConfirmation = (o: OrderState) => o.status === "fulfilled" && !o.received;

/** Marked not paid by the store, waiting for the customer to pay again. */
export const needsPayment = (o: OrderState) => o.status === "pending" && !!o.paymentFailedAt;

export function statusLabel(o: OrderState) {
  switch (o.status) {
    case "pending":
      return o.paymentFailedAt ? "Payment not received" : "Awaiting payment";
    case "paid":
      return "Paid";
    case "shipped":
      return o.pickup ? "Ready for pickup" : "On its way";
    case "fulfilled":
      return o.received ? "Completed" : o.pickup ? "Collected" : "Delivered";
    case "cancelled":
      return "Cancelled";
  }
}

/** What the account pages ask the customer about: a delivery to confirm, or a payment to make again. */
export type OrderAsk = {
  /** Changes when the store asks again, so a question put off once comes back. */
  key: string;
  kind: "confirm" | "pay";
  id: string;
  number: number;
  pickup: boolean;
  /** When the store delivered it, or marked it not paid. */
  since: string | null;
  /** The method of the payment that did not arrive. */
  method: string | null;
};

export function asksFor(orders: (OrderState & { id: string; number: number; deliveredAt: string | null; method: string | null })[]): OrderAsk[] {
  const asks: OrderAsk[] = [];
  for (const o of orders) {
    if (needsPayment(o)) {
      asks.push({ key: `${o.id}:pay:${o.paymentFailedAt}`, kind: "pay", id: o.id, number: o.number, pickup: o.pickup, since: o.paymentFailedAt, method: o.method });
    } else if (awaitsConfirmation(o)) {
      asks.push({ key: `${o.id}:confirm:${o.deliveredAt}`, kind: "confirm", id: o.id, number: o.number, pickup: o.pickup, since: o.deliveredAt, method: o.method });
    }
  }
  // Paying again first: the order waits on it.
  return asks.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "pay" ? -1 : 1));
}
