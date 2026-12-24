import { lang } from "next/root-params";
import type { SiteSettings } from "@/lib/settings";
import { defaultLocale, hasLocale, type Locale } from "./config";
import { DICTIONARIES } from "./dictionaries";
import { createTranslator, type Messages, type Namespace } from "./translate";

/**
 * The language of the page being rendered: the [lang] segment the proxy rewrote the address to.
 * Server Components only; Server Actions use getActionLocale (i18n/action).
 */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return hasLocale(value) ? value : defaultLocale;
}

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale];
}

/** t() for Server Components, optionally scoped to a branch: getT("checkout.form"). */
export async function getT<N extends Namespace | undefined = undefined>(namespace?: N) {
  const locale = await getLocale();
  return createTranslator(locale, DICTIONARIES[locale], namespace);
}

/**
 * The dashboard's store copy, in the page's language. English is what the dashboard holds;
 * in Amharic each field it has a translation for is replaced, and the rest (prices, the
 * phone number, images) is kept.
 */
export function localizeSettings(settings: SiteSettings, locale: Locale): SiteSettings {
  if (locale === defaultLocale) return settings;
  type Content = Record<string, Record<string, string>>;
  const content = DICTIONARIES[locale].siteContent as Content;
  const english = DICTIONARIES[defaultLocale].siteContent as Content;
  const out = { ...settings } as Record<string, Record<string, unknown>>;
  for (const [group, fields] of Object.entries(content)) {
    if (!out[group]) continue;
    out[group] = { ...out[group] };
    for (const [field, text] of Object.entries(fields)) {
      // Names written the same in both (the store name, the copyright) keep the dashboard's value.
      if (text !== english[group]?.[field]) out[group][field] = text;
    }
  }
  return out as SiteSettings;
}
