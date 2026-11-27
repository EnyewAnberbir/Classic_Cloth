"use client";

import { createContext, useContext } from "react";
import { usdCents } from "@/lib/pricing";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings";

const SettingsContext = createContext<SiteSettings>(DEFAULT_SETTINGS);

/** Hands the CMS settings, read once on the server, to client components. */
export function SettingsProvider({ value, children }: { value: SiteSettings; children: React.ReactNode }) {
  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings() {
  return useContext(SettingsContext);
}

/** Shipping for a subtotal, with the rates set in the dashboard (in santim). */
export function useShipping() {
  const { shipping } = useSettings();
  return {
    freeOver: shipping.free_over_cents,
    flat: shipping.flat_cents,
    note: shipping.note,
    costFor: (subtotal: number) => (subtotal === 0 || subtotal >= shipping.free_over_cents ? 0 : shipping.flat_cents),
    /** The shipping cost in USD cents, at the fixed rate. */
    usdFor: (subtotal: number) => usdCents(subtotal === 0 || subtotal >= shipping.free_over_cents ? 0 : shipping.flat_cents),
  };
}
