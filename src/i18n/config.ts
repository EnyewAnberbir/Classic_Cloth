/** The store's languages. Every page lives under app/[lang]; the proxy picks one per visit. */
export const locales = ["en", "am"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** The cookie that remembers the shopper's language, set by the switch in the header. */
export const LOCALE_COOKIE = "locale";

export const hasLocale = (value: unknown): value is Locale => locales.includes(value as Locale);

/** Each language named in itself, for the switch. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", am: "አማርኛ" };

/** The locale Intl formats dates and plurals with. Prices keep their own format (lib/format). */
export const INTL_LOCALE: Record<Locale, string> = { en: "en-GB", am: "am-ET" };

/** Formats a date in the shopper's language, e.g. "23 Dec 2026" or "23 ዲሴም 2026". */
export function formatDate(locale: Locale, value: string | number | Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], options).format(new Date(value));
}
