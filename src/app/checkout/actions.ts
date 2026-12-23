"use server";

import { announceOrder } from "@/lib/order-broadcast";
import { ADMIN_CHANNEL, isMissingMigration } from "@/lib/order-updates";
import { createClient } from "@/lib/supabase/server";

export type DeliveryMode = "delivery" | "pickup";

export type CheckoutInput = {
  /** Only used when nobody is signed in: a signed-in order takes the account's email and name. */
  email: string;
  name: string;
  delivery: {
    mode: DeliveryMode;
    /** Where the courier goes: filled from the map, then corrected by the customer. */
    area: string;
    city: string;
    details: string;
    phone: string;
    lat?: number;
    lng?: number;
  };
  items: { slug: string; color: string; size: string; quantity: number }[];
  /** The method chosen at checkout. Never card numbers: only brand and last four digits. */
  payment?: { method: string; [k: string]: string };
};

const PAYMENT_METHODS = ["card", "telebirr", "cbe"];
const ET_PHONE = /^(?:\+?251|0)?(9|7)\d{8}$/;

/** Keeps only short, known payment fields, so nothing sensitive or oversized is stored. */
function cleanPayment(p: CheckoutInput["payment"]) {
  if (!p || !PAYMENT_METHODS.includes(p.method)) return null;
  const out: Record<string, string> = { method: p.method, status: "unpaid" };
  for (const k of ["provider", "brand", "last4", "phone", "option", "reference"]) {
    if (typeof p[k] === "string" && p[k]) out[k] = p[k].slice(0, k === "last4" ? 4 : 40);
  }
  return out;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const coord = (v: unknown, limit: number) =>
  typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= limit ? Math.round(v * 1e6) / 1e6 : null;

export type CheckoutResult =
  | { ok: true; orderNumber: string; demo: boolean }
  | { ok: false; error: string };

/**
 * Places the order. Prices are recalculated in the database by place_order(),
 * so nothing the browser sends can change what is charged; pickup orders ship free.
 * Payment is not wired up yet: orders are created as "pending".
 */
export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  if (!input.items.length) return { ok: false, error: "Your bag is empty." };

  const d = input.delivery ?? ({} as CheckoutInput["delivery"]);
  const mode: DeliveryMode = d.mode === "pickup" ? "pickup" : "delivery";
  const phone = text(d.phone, 16).replace(/[\s-]/g, "");
  if (!ET_PHONE.test(phone)) return { ok: false, error: "Enter a phone number we can call, e.g. 09 12 34 56 78." };
  const area = text(d.area, 120);
  const city = text(d.city, 80);
  const details = text(d.details, 240);
  if (mode === "delivery" && (!area || !city)) {
    return { ok: false, error: "Set the delivery location: the area and the city." };
  }

  const supabase = await createClient();

  // A signed-in customer orders as their account; a guest gives an email and name.
  let email = text(input.email, 120).toLowerCase();
  let name = text(input.name, 120);
  if (supabase) {
    // Read from the signed session token, verified here: no round trip to the auth server,
    // which keeps "Pay" quick. place_order() itself charges to auth.uid() from the same token.
    const { data: auth } = await supabase.auth.getClaims();
    const claims = auth?.claims;
    if (claims?.email) {
      email = claims.email;
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", claims.sub).maybeSingle();
      name = profile?.full_name || (claims.user_metadata?.full_name as string | undefined) || name || email.split("@")[0];
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email." };
  if (!name) return { ok: false, error: "Enter your full name." };

  if (!supabase) {
    // Demo mode: no database yet, so hand back a pretend order number.
    return { ok: true, orderNumber: `DEMO-${Math.floor(1000 + Math.random() * 9000)}`, demo: true };
  }

  const lat = coord(d.lat, 90);
  const lng = coord(d.lng, 180);
  const { data, error } = await supabase.rpc("place_order", {
    p_email: email,
    p_items: input.items,
    p_shipping_address: {
      name,
      phone,
      delivery: mode,
      // Kept in the fields the dashboard already shows: address line and city.
      address: mode === "pickup" ? "Pickup in store" : [details, area].filter(Boolean).join(", "),
      area: mode === "pickup" ? "" : area,
      details: mode === "pickup" ? "" : details,
      city: mode === "pickup" ? "" : city,
      country: "Ethiopia",
      ...(mode === "delivery" && lat !== null && lng !== null ? { lat, lng } : {}),
      payment: cleanPayment(input.payment),
    },
  });
  if (error || !data?.[0]) {
    console.error("[checkout]", error?.message);
    return { ok: false, error: "We could not place the order. Please try again." };
  }
  return { ok: true, orderNumber: String(data[0].order_number), demo: false };
}

export type RetryResult = { ok: true } | { ok: false; error: string };

/**
 * Pays again for an order the store marked not paid. The new payment goes to the store
 * to check, as at checkout; the amount stays the order's total (retry_order_payment()
 * takes no price from here, and only accepts the customer's own order).
 */
export async function retryPayment(orderId: string, payment: CheckoutInput["payment"]): Promise<RetryResult> {
  if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) return { ok: false, error: "We could not find that order." };
  const clean = cleanPayment(payment);
  if (!clean) return { ok: false, error: "Choose how you would like to pay." };
  if (clean.phone && !ET_PHONE.test(clean.phone.replace(/[\s-]/g, ""))) return { ok: false, error: "Enter the phone number you pay from, e.g. 09 12 34 56 78." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "The store is not connected yet." };
  const { error } = await supabase.rpc("retry_order_payment", { p_order: orderId, p_payment: clean });
  if (error) {
    console.error("[checkout] pay again:", error.code, error.message);
    if (isMissingMigration(error)) return { ok: false, error: "Paying again is not switched on yet. Please call us to pay." };
    if (error.code === "P0002") return { ok: false, error: "This order is not waiting for a payment any more." };
    if (error.code === "42501") return { ok: false, error: "Please sign in again, then pay." };
    return { ok: false, error: "We could not send your payment. Please try again." };
  }
  await announceOrder(ADMIN_CHANNEL, orderId);
  return { ok: true };
}
