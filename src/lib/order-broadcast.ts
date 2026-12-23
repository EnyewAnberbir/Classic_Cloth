import "server-only";
import { ORDER_UPDATED } from "./order-updates";
import { createPublicClient } from "./supabase/server";

/**
 * Tells the pages listening on `channel` that an order changed, so they redraw without
 * a reload (see lib/order-updates). Best effort: the change is saved whatever happens here.
 */
export async function announceOrder(channel: string, id: string) {
  const supabase = createPublicClient();
  if (!supabase) return;
  const ch = supabase.channel(channel);
  try {
    await ch.httpSend(ORDER_UPDATED, { id }, { timeout: 4000 });
  } catch (e) {
    console.warn("[orders] could not announce the update:", e instanceof Error ? e.message : e);
  } finally {
    void supabase.removeChannel(ch);
  }
}
