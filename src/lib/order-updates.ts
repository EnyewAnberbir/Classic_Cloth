/**
 * Live order updates, over Supabase Realtime broadcast: the server announces that an
 * order changed, and the pages showing it read their orders again. The message only
 * carries the order id; what is shown always comes from the database, under its rules.
 */
export const ORDER_UPDATED = "order-updated";

/** One customer's account pages listen here, for changes the store makes. */
export const orderChannel = (userId: string) => `orders:${userId}`;

/** The dashboard listens here, for what customers do: confirm a delivery, pay again. */
export const ADMIN_CHANNEL = "orders:admin";

/**
 * Delivery confirmation and paying again, read from an orders row selected with "*".
 * The columns exist once supabase/migrations/20261213120000_order_confirmation.sql has
 * run; before that, delivered orders count as received and no payment is marked failed.
 */
export function orderFlags(row: object) {
  const r = row as { received_at?: string | null; payment_failed_at?: string | null };
  return {
    received: "received_at" in r ? !!r.received_at : true,
    receivedAt: r.received_at ?? null,
    paymentFailedAt: r.payment_failed_at ?? null,
  };
}

/** The database answers this way while the confirmation migration has not run. */
export const MIGRATION_HINT =
  "The store's database needs an update: run supabase/migrations/20261213120000_order_confirmation.sql in the Supabase SQL editor.";

export function isMissingMigration(error: { code?: string } | null) {
  // Unknown column (PGRST204, 42703) or function (PGRST202, 42883).
  return !!error && ["PGRST204", "PGRST202", "42703", "42883"].includes(error.code ?? "");
}
