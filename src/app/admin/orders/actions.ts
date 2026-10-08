"use server";

import { asAdmin, dbError, type ActionResult } from "@/lib/admin";
import { ORDER_STATUSES, type OrderStatus } from "./statuses";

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
