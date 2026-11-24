import { money, usd } from "@/lib/format";
import { usdCents } from "@/lib/pricing";

/**
 * A price in birr with its USD equivalent beside it, at the fixed rate.
 * Pass `usdAmount` for totals, so they are the sum of what each line shows
 * rather than a fresh conversion of the birr total.
 */
export function Price({
  santim,
  usdAmount,
  stacked = false,
  className = "",
  usdClassName = "text-[0.78em]",
}: {
  santim: number;
  /** USD cents. Defaults to `santim` converted. */
  usdAmount?: number;
  /** USD on its own line under the birr price. */
  stacked?: boolean;
  className?: string;
  /** Size and face of the USD amount, e.g. smaller sans under a large serif total. */
  usdClassName?: string;
}) {
  const dollars = usd(usdAmount ?? usdCents(santim));
  return (
    <span className={`whitespace-nowrap tabular-nums ${stacked ? "inline-flex flex-col items-end" : ""} ${className}`}>
      <span>{money(santim)}</span>
      <span className={`${stacked ? "mt-0.5" : "ml-2"} ${usdClassName} text-muted`}>{dollars}</span>
    </span>
  );
}
