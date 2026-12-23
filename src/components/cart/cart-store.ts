"use client";

import { useSyncExternalStore } from "react";
import { lineUsdCents } from "@/lib/pricing";
import type { CartLine } from "@/lib/types";

/**
 * Tiny cart store kept in localStorage so guests keep their bag across visits.
 * Signed-in carts can be mirrored to the `cart_items` table later.
 */
/** `pending`: pieces on their way to the bag (see BagDrop), not yet counted in the header. */
type State = { lines: CartLine[]; open: boolean; bump: number; pending: number };

/** A piece dropping into the shopping bag: where it was on the page, and what to do once the bag arrives. */
export type Drop = { id: number; from: HTMLElement; image?: string; land: () => void };
let dropper: ((drop: Drop) => void) | null = null;
let drops = 0;

/** Lets the shopping bag animation (BagDrop) take each piece added with a place on the page. */
export function onDrop(fn: (drop: Drop) => void) {
  dropper = fn;
  return () => {
    if (dropper === fn) dropper = null;
  };
}

// v2: prices are in santim (ETB). Bags saved under v1 held US cents and are dropped.
const KEY = "ethio-classic-cart-v2";
const EMPTY: State = { lines: [], open: false, bump: 0, pending: 0 };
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
  /**
   * Adds a piece. Given `from`, the element showing it, the piece first drops into a
   * shopping bag that flies to the header; the count and the drawer wait for it.
   */
  add(line: Omit<CartLine, "key" | "quantity">, quantity = 1, from?: HTMLElement | null) {
    hydrate();
    const key = `${line.productId}:${line.color.name}:${line.size}`;
    const existing = state.lines.find((l) => l.key === key);
    const lines = existing
      ? state.lines.map((l) =>
          l.key === key ? { ...l, quantity: Math.min(20, l.quantity + quantity) } : l,
        )
      : [...state.lines, { ...line, key, quantity }];
    if (from && dropper) {
      // Saved now, so nothing is lost if the page changes mid-flight; shown once the bag lands.
      set({ lines, pending: state.pending + quantity });
      let landed = false;
      const land = () => {
        if (landed) return;
        landed = true;
        set({ pending: Math.max(0, state.pending - quantity), open: true, bump: state.bump + 1 });
      };
      dropper({ id: ++drops, from, image: line.image, land });
      // In case the animation never finishes (a hidden tab, a page torn down).
      setTimeout(land, 4000);
      return;
    }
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
  const count = Math.max(0, s.lines.reduce((n, l) => n + l.quantity, 0) - s.pending);
  const subtotal = s.lines.reduce((n, l) => n + l.quantity * l.priceCents, 0);
  // USD as each line shows it, so the total is the sum of the lines.
  const subtotalUsd = s.lines.reduce((n, l) => n + lineUsdCents(l.priceCents, l.quantity), 0);
  return { ...s, count, subtotal, subtotalUsd };
}

// Shipping rates are set in the admin dashboard (Content → Shipping); see useShipping().
