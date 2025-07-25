"use server";

import { createClient } from "@/lib/supabase/server";

export type CheckoutInput = {
  email: string;
  name: string;
  address: string;
  city: string;
  postal: string;
  country: string;
  items: { slug: string; color: string; size: string; quantity: number }[];
  /** The method chosen at checkout. Never card numbers: only brand and last four digits. */
  payment?: { method: string; [k: string]: string };
};

const PAYMENT_METHODS = ["card", "telebirr", "cbe"];

/** Keeps only short, known payment fields, so nothing sensitive or oversized is stored. */
function cleanPayment(p: CheckoutInput["payment"]) {
  if (!p || !PAYMENT_METHODS.includes(p.method)) return null;
  const out: Record<string, string> = { method: p.method, status: "unpaid" };
  for (const k of ["provider", "brand", "last4", "phone", "option", "reference"]) {
    if (typeof p[k] === "string" && p[k]) out[k] = p[k].slice(0, k === "last4" ? 4 : 40);
  }
  return out;
}

export type CheckoutResult =
  | { ok: true; orderNumber: string; demo: boolean }
  | { ok: false; error: string };

/**
 * Places the order. Prices are recalculated in the database by place_order(),
 * so nothing the browser sends can change what is charged.
 * Payment is not wired up yet: orders are created as "pending".
 */
export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email." };
  if (!input.name.trim() || !input.address.trim() || !input.city.trim()) {
    return { ok: false, error: "Fill in your name and address." };
  }
  if (!input.items.length) return { ok: false, error: "Your bag is empty." };

  const supabase = await createClient();
  if (!supabase) {
    // Demo mode: no database yet, so hand back a pretend order number.
    return { ok: true, orderNumber: `DEMO-${Math.floor(1000 + Math.random() * 9000)}`, demo: true };
  }

  const { data, error } = await supabase.rpc("place_order", {
    p_email: email,
    p_items: input.items,
    p_shipping_address: {
      name: input.name,
      address: input.address,
      city: input.city,
      postal: input.postal,
      country: input.country,
      payment: cleanPayment(input.payment),
    },
  });
  if (error || !data?.[0]) {
    console.error("[checkout]", error?.message);
    return { ok: false, error: "We could not place the order. Please try again." };
  }
  return { ok: true, orderNumber: String(data[0].order_number), demo: false };
}
