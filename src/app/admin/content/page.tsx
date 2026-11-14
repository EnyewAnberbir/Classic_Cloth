import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { SETTINGS_FORM, mergeSettings } from "@/lib/settings";
import { Notice, PageHeader } from "../_components/ui";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Content" };

export default async function ContentPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("site_settings").select("key, value");
  const settings = mergeSettings(data ?? []) as unknown as Record<string, Record<string, string | number>>;

  return (
    <>
      <PageHeader eyebrow="CMS" title="Content" />
      {error && (
        <Notice>
          The settings table is missing, so the store is using its built-in copy. Run the admin migration to edit it here.
        </Notice>
      )}
      <p className="mb-6 max-w-2xl text-[13px] text-muted">
        The words and settings around the catalog. Products, collections and showroom looks have their own pages.
      </p>
      <div className="grid gap-6 2xl:grid-cols-2">
        {SETTINGS_FORM.map((g) => (
          <SettingsForm key={g.key} group={g} value={settings[g.key]} />
        ))}
      </div>
    </>
  );
}
