export const CURRENCY = "USD";

const fmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function money(cents: number) {
  return fmt.format(cents / 100);
}
