import { Fragment, createElement, type ReactNode } from "react";
import type en from "./dictionaries/en.json";
import { INTL_LOCALE, type Locale } from "./config";

/** The dictionary's shape. am.json has the same keys; any it lacks fall back to English. */
export type Messages = typeof en;

/** Store copy edited in the dashboard. It reaches pages through the settings, not through t(). */
type SiteContent = "siteContent";

type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];
type AllKeys = Exclude<Leaves<Messages>, `${SiteContent}.${string}`>;
type PluralBase<K> = K extends `${infer B}_one` | `${infer B}_other` ? B : never;

/** Every key t() takes. A plural pair (pieces_one, pieces_other) is asked for as "pieces", with a count. */
export type MessageKey = Exclude<AllKeys, `${string}_one` | `${string}_other`> | PluralBase<AllKeys>;

type Prefixes<K> = K extends `${infer A}.${infer B}` ? A | `${A}.${Prefixes<B>}` : never;
/** A branch of the dictionary that useT("checkout.form") or getT("checkout.form") can be scoped to. */
export type Namespace = Prefixes<MessageKey>;

/** The keys under a namespace, without its prefix; all keys when there is none. */
export type KeyIn<N extends Namespace | undefined> = N extends Namespace
  ? MessageKey extends infer K
    ? K extends `${N}.${infer Rest}`
      ? Rest
      : never
    : never
  : MessageKey;

/** Values for the {placeholders}. */
export type Vars = Record<string, string | number>;
/** A function for each <tag>…</tag>, given the words inside it: { email: (text) => <b>{text}</b> }. */
export type Tags = Record<string, (chunks: string) => ReactNode>;

export type Translator<N extends Namespace | undefined = undefined> = {
  /** The text for a key, with {placeholders} filled in. Give `count` to choose between _one and _other. */
  (key: KeyIn<N>, vars?: Vars): string;
  /** The same, with each <tag>…</tag> rendered by the function given for it in `tags`. */
  rich(key: KeyIn<N>, tags: Tags, vars?: Vars): ReactNode;
  locale: Locale;
};

const TAG = /<(\w+)>([\s\S]*?)<\/\1>/g;

function fill(text: string, vars: Vars | undefined) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

export function createTranslator<N extends Namespace | undefined = undefined>(
  locale: Locale,
  messages: Messages,
  namespace?: N,
): Translator<N> {
  const plurals = new Intl.PluralRules(INTL_LOCALE[locale]);

  const lookup = (path: string) => {
    let node: unknown = messages;
    for (const part of path.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
    return typeof node === "string" ? node : undefined;
  };

  const template = (key: string, vars?: Vars) => {
    const path = namespace ? `${namespace}.${key}` : key;
    const count = vars?.count;
    if (typeof count === "number") {
      const form = lookup(`${path}_${plurals.select(count)}`) ?? lookup(`${path}_other`);
      if (form !== undefined) return form;
    }
    const text = lookup(path);
    if (text === undefined && process.env.NODE_ENV !== "production") console.warn(`[i18n] missing "${path}"`);
    return text ?? path;
  };

  // Plain text drops the tags and keeps their words (for aria-labels, titles, alt text).
  const t = ((key: string, vars?: Vars) => fill(template(key, vars).replace(TAG, "$2"), vars)) as unknown as Translator<N>;

  t.rich = (key, tags, vars) => {
    // Split on the tags before filling in values, so a value can never be read as markup.
    const text = template(key, vars);
    const parts: ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(TAG)) {
      const [whole, tag, chunks] = match;
      if (match.index > last) parts.push(fill(text.slice(last, match.index), vars));
      const render = tags[tag];
      const inner = fill(chunks, vars);
      parts.push(createElement(Fragment, { key: parts.length }, render ? render(inner) : inner));
      last = match.index + whole.length;
    }
    if (last < text.length) parts.push(fill(text.slice(last), vars));
    return parts.length === 1 ? parts[0] : parts;
  };

  t.locale = locale;
  return t;
}

/** Fills keys missing from a translation with the English text, so a gap shows English, never a key. */
export function withFallback<T>(base: T, over: unknown): T {
  if (typeof base === "string") return (typeof over === "string" && over ? over : base) as T;
  if (!base || typeof base !== "object") return base;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(base)) {
    out[key] = withFallback(value, (over as Record<string, unknown> | undefined)?.[key]);
  }
  return out as T;
}
