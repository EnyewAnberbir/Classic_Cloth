import { cookies } from "next/headers";
import { LOCALE_COOKIE, defaultLocale, hasLocale, type Locale } from "./config";
import { DICTIONARIES } from "./dictionaries";
import { createTranslator, type Namespace } from "./translate";

/**
 * The shopper's language inside a Server Action, which cannot read the route's [lang] segment
 * (next/root-params): the cookie the proxy chose the page by.
 */
export async function getActionLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return hasLocale(value) ? value : defaultLocale;
}

/** t() for Server Actions, optionally scoped to a branch: getActionT("checkout.errors"). */
export async function getActionT<N extends Namespace | undefined = undefined>(namespace?: N) {
  const locale = await getActionLocale();
  return createTranslator(locale, DICTIONARIES[locale], namespace);
}
