"use server";

import { asAdmin, dbError, type ActionResult } from "@/lib/admin";
import { announceOrder } from "@/lib/order-broadcast";
import { MIGRATION_HINT, isMissingMigration, orderChannel } from "@/lib/order-updates";
import { ORDER_STATUSES, canMove, type OrderStatus } from "./statuses";

/** Saves the internal notes, and optionally a status chosen by hand. */
export async function updateOrder(id: string, input: { status: OrderStatus; notes: string }): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    if (!ORDER_STATUSES.includes(input.status)) return { ok: false, error: "Unknown status." };
    const { data, error } = await supabase
      .from("orders")
      .update({ status: input.status, notes: input.notes.trim(), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("user_id");
    if (error) return { ok: false, error: dbError(error)! };
    await tellCustomer(data?.[0]?.user_id, id);
    return { ok: true, message: "Order updated." };
  });
}

const DONE: Partial<Record<OrderStatus, string>> = {
  paid: "Payment confirmed. The customer now sees it as paid.",
  shipped: "Sent on. The customer now sees it on its way.",
  fulfilled: "Marked as delivered. The customer is asked to confirm they received it.",
  cancelled: "Order cancelled.",
  pending: "Moved back to awaiting payment.",
};

/**
 * Moves an order one step along its flow. Only applies if the order is still at
 * `from`, so two people clicking at once cannot skip a step. The database stamps
 * the time of the step (see the order_timeline migration).
 */
export async function moveOrder(id: string, from: OrderStatus, to: OrderStatus): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    if (!ORDER_STATUSES.includes(from) || !ORDER_STATUSES.includes(to) || !canMove(from, to)) {
      return { ok: false, error: "That step is not allowed from here." };
    }
    const { data, error } = await supabase
      .from("orders")
      .update({ status: to, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", from)
      .select("id, user_id");
    if (error) return { ok: false, error: dbError(error)! };
    if (!data?.length) return { ok: false, error: "This order changed meanwhile. Reload the page to see where it is now." };
    await tellCustomer(data[0].user_id, id);
    return { ok: true, message: DONE[to] ?? "Order updated." };
  });
}

/**
 * The payment never arrived: the order goes back to awaiting payment, marked not
 * paid, and the customer is told and asked to pay again (see the order_confirmation
 * migration). From awaiting payment, or from paid when it was confirmed by mistake.
 */
export async function markNotPaid(id: string, from: OrderStatus): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    if (from !== "pending" && from !== "paid") return { ok: false, error: "Only an order awaiting payment or paid can be marked not paid." };
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("orders")
      .update({ status: "pending", payment_failed_at: now, updated_at: now })
      .eq("id", id)
      .eq("status", from)
      .select("id, user_id");
    if (error) return { ok: false, error: isMissingMigration(error) ? MIGRATION_HINT : dbError(error)! };
    if (!data?.length) return { ok: false, error: "This order changed meanwhile. Reload the page to see where it is now." };
    await tellCustomer(data[0].user_id, id);
    return {
      ok: true,
      message: data[0].user_id
        ? "Marked as not paid. The customer is asked to pay again."
        : "Marked as not paid. This was a guest order: call the customer to arrange payment.",
    };
  });
}

/**
 * Completes a delivered order for the customer, when they confirmed some other way
 * (on the phone, at the counter) instead of on "My orders".
 */
export async function completeOrder(id: string): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("orders")
      .update({ received_at: now, updated_at: now })
      .eq("id", id)
      .eq("status", "fulfilled")
      .is("received_at", null)
      .select("id, user_id");
    if (error) return { ok: false, error: isMissingMigration(error) ? MIGRATION_HINT : dbError(error)! };
    if (!data?.length) return { ok: false, error: "This order changed meanwhile. Reload the page to see where it is now." };
    await tellCustomer(data[0].user_id, id);
    return { ok: true, message: "Completed. The customer sees it under “Completed”." };
  });
}

/** Lets the customer's open account pages redraw. Guest orders have no account page. */
async function tellCustomer(userId: string | null | undefined, id: string) {
  if (userId) await announceOrder(orderChannel(userId), id);
}
