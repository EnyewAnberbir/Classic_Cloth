"use client";

import { useSyncExternalStore } from "react";
import { lineUsdCents } from "@/lib/pricing";
import type { CartLine } from "@/lib/types";

/**
 * Tiny cart store kept in localStorage so guests keep their bag across visits.
 * Signed-in carts can be mirrored to the `cart_items` table later.
 */
type State = { lines: CartLine[]; open: boolean; bump: number };

// v2: prices are in santim (ETB). Bags saved under v1 held US cents and are dropped.
const KEY = "enex-cart-v2";
const EMPTY: State = { lines: [], open: false, bump: 0 };
let state: State = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...state, lines: JSON.parse(raw) as CartLine[] };
  } catch {
    // Ignore a corrupt cart.
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state.lines));
  } catch {
    // Storage can be full or blocked; the cart still works for this visit.
  }
  listeners.forEach((l) => l());
}

export const cart = {
  add(line: Omit<CartLine, "key" | "quantity">, quantity = 1) {
    hydrate();
    const key = `${line.productId}:${line.color.name}:${line.size}`;
    const existing = state.lines.find((l) => l.key === key);
    const lines = existing
      ? state.lines.map((l) =>
          l.key === key ? { ...l, quantity: Math.min(20, l.quantity + quantity) } : l,
        )
      : [...state.lines, { ...line, key, quantity }];
    set({ lines, open: true, bump: state.bump + 1 });
  },
  setQuantity(key: string, quantity: number) {
    const lines =
      quantity <= 0
        ? state.lines.filter((l) => l.key !== key)
        : state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, quantity) } : l));
    set({ lines });
  },
  remove(key: string) {
    set({ lines: state.lines.filter((l) => l.key !== key) });
  },
  clear() {
    set({ lines: [] });
  },
  open() {
    set({ open: true });
  },
  close() {
    set({ open: false });
  },
};

function subscribe(cb: () => void) {
  hydrate();
  listeners.add(cb);
  // Let components that mounted before hydration pick up the stored cart.
  queueMicrotask(cb);
  return () => listeners.delete(cb);
}

export function useCart() {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
  const count = s.lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = s.lines.reduce((n, l) => n + l.quantity * l.priceCents, 0);
  // USD as each line shows it, so the total is the sum of the lines.
  const subtotalUsd = s.lines.reduce((n, l) => n + lineUsdCents(l.priceCents, l.quantity), 0);
  return { ...s, count, subtotal, subtotalUsd };
}

// Shipping rates are set in the admin dashboard (Content → Shipping); see useShipping().
