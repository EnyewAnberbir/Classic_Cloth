"use server";

import { announceOrder } from "@/lib/order-broadcast";
import { ADMIN_CHANNEL, isMissingMigration } from "@/lib/order-updates";
import { createClient } from "@/lib/supabase/server";

export type ConfirmResult = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * The customer says a delivered order reached them: it is completed, on "My orders"
 * and on the dashboard. confirm_order_received() only accepts their own delivered orders.
 */
export async function confirmReceived(orderId: string): Promise<ConfirmResult> {
  if (typeof orderId !== "string" || !UUID.test(orderId)) return { ok: false, error: "We could not find that order." };
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "The store is not connected yet." };

  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { ok: false, error: "Please sign in again, then confirm." };

  const { error } = await supabase.rpc("confirm_order_received", { p_order: orderId });
  if (error) {
    console.error("[orders] confirm received:", error.code, error.message);
    if (isMissingMigration(error)) return { ok: false, error: "Confirming is not switched on yet. Please call us and we will close the order." };
    if (error.code === "P0002") return { ok: false, error: "This order is not waiting for your confirmation any more. Reload the page to see where it is." };
    return { ok: false, error: "We could not confirm it just now. Please try again." };
  }
  await announceOrder(ADMIN_CHANNEL, orderId);
  return { ok: true };
}
