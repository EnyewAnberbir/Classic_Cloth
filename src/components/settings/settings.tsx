import { getSettings } from "@/lib/catalog";
import { SettingsProvider } from "./settings-provider";

/** Reads the CMS settings (cached) and provides them to the client tree. */
export async function Settings({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return <SettingsProvider value={settings}>{children}</SettingsProvider>;
}
