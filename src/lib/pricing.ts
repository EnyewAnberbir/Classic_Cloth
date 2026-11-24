/**
 * Store pricing. Prices are set in Ethiopian birr and stored in santim
 * (ETB × 100) in every `*_cents` field: products, the bag, orders and settings.
 * USD prices are derived from them at a fixed rate, never from a live API.
 */

/** Fixed exchange rate: 1 USD = 190 ETB. */
export const USD_RATE = 190;

/** The price of one complete look in each collection, in birr. */
export const OUTFIT_PRICE_ETB: Record<string, number> = {
  men: 10_000,
  women: 10_000,
  couple: 15_000,
};

/**
 * USD cents for a price in santim, rounded to the cent. Always convert a unit
 * price and multiply by the quantity after, so totals are the sum of what each
 * line shows.
 */
export function usdCents(santim: number) {
  return Math.round(santim / USD_RATE);
}

/** A line's USD amount: its unit price converted, times the quantity. */
export function lineUsdCents(unitSantim: number, quantity = 1) {
  return usdCents(unitSantim) * quantity;
}
