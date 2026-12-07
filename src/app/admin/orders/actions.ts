"use server";

import { asAdmin, dbError, type ActionResult } from "@/lib/admin";
import { ORDER_STATUSES, canMove, type OrderStatus } from "./statuses";

/** Saves the internal notes, and optionally a status chosen by hand. */
export async function updateOrder(id: string, input: { status: OrderStatus; notes: string }): Promise<ActionResult> {
  return asAdmin(async ({ supabase }) => {
    if (!ORDER_STATUSES.includes(input.status)) return { ok: false, error: "Unknown status." };
    const { error } = await supabase
      .from("orders")
      .update({ status: input.status, notes: input.notes.trim(), updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return { ok: false, error: dbError(error)! };
    return { ok: true, message: "Order updated." };
  });
}

const DONE: Partial<Record<OrderStatus, string>> = {
  paid: "Payment confirmed. The customer now sees it as paid.",
  shipped: "Sent on. The customer now sees it on its way.",
  fulfilled: "Completed. The customer sees it as delivered.",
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
      .select("id");
    if (error) return { ok: false, error: dbError(error)! };
    if (!data?.length) return { ok: false, error: "This order changed meanwhile. Reload the page to see where it is now." };
    return { ok: true, message: DONE[to] ?? "Order updated." };
  });
}
