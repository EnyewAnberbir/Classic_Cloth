import { usdCents } from "./pricing";

/** The store's currency. Every `*_cents` amount is in santim (ETB × 100); see lib/pricing. */
export const CURRENCY = "ETB";

const etb = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "ETB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** A price in santim, in birr: "ETB 10,000". */
export function money(santim: number) {
  return etb.format(santim / 100);
}

/** An amount in USD cents, always to two decimals: "$52.63". */
export function usd(cents: number) {
  return dollars.format(cents / 100);
}

/** A price in santim, shown in USD at the fixed rate. */
export function usdOf(santim: number) {
  return usd(usdCents(santim));
}

/** Both currencies in one line, for buttons and plain text: "ETB 10,000 · $52.63". */
export function dualMoney(santim: number, usdAmountCents = usdCents(santim)) {
  return `${money(santim)} · ${usd(usdAmountCents)}`;
}
