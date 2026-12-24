import { getSettings } from "@/lib/catalog";
import { getLocale, localizeSettings } from "@/i18n/server";
import { SettingsProvider } from "./settings-provider";

/** Reads the CMS settings (cached), in the page's language, and provides them to the client tree. */
export async function Settings({ children }: { children: React.ReactNode }) {
  const settings = localizeSettings(await getSettings(), await getLocale());
  return <SettingsProvider value={settings}>{children}</SettingsProvider>;
}
