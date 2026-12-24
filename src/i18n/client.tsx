"use client";

import { createContext, use, useMemo } from "react";
import type { Locale } from "./config";
import { createTranslator, type Messages, type Namespace } from "./translate";

const I18nContext = createContext<{ locale: Locale; messages: Messages } | null>(null);

/** Hands the page's language and its dictionary to Client Components (see app/[lang]/layout). */
export function I18nProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

function useI18n() {
  const value = use(I18nContext);
  if (!value) throw new Error("useT and useLocale need an <I18nProvider> above them.");
  return value;
}

export function useLocale(): Locale {
  return useI18n().locale;
}

/** t() for Client Components, optionally scoped to a branch: useT("cart.drawer"). */
export function useT<N extends Namespace | undefined = undefined>(namespace?: N) {
  const { locale, messages } = useI18n();
  return useMemo(() => createTranslator(locale, messages, namespace), [locale, messages, namespace]);
}
