import type { Locale } from "../config";
import { withFallback, type Messages } from "../translate";
import am from "./am.json";
import en from "./en.json";

/** Each language's full dictionary; a key missing from a translation shows the English text. */
export const DICTIONARIES: Record<Locale, Messages> = { en, am: withFallback(en, am) };
