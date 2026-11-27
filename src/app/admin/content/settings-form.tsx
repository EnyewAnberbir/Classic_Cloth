"use client";

import { useState } from "react";
import type { SETTINGS_FORM } from "@/lib/settings";
import { ImageInput, Status, useAction } from "../_components/client";
import { Field, Section } from "../_components/ui";
import { saveSettings } from "./actions";

type Group = (typeof SETTINGS_FORM)[number];

export function SettingsForm({ group, value }: { group: Group; value: Record<string, string | number> }) {
  const { pending, status, run } = useAction();
  // Money is edited in birr and stored in santim (ETB × 100).
  const [v, setV] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      group.fields.map((f) => [f.name, f.type === "money" ? String(Number(value[f.name] ?? 0) / 100) : String(value[f.name] ?? "")]),
    ),
  );

  return (
    <Section title={group.title} help={group.help}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const out: Record<string, unknown> = {};
          for (const f of group.fields) out[f.name] = f.type === "money" ? Math.round(Number(v[f.name]) * 100) : v[f.name];
          run(() => saveSettings(group.key, out));
        }}
      >
        {group.fields.map((f) => (
          <Field key={f.name} label={f.label} className={f.type === "textarea" || f.type === "image" ? "md:col-span-2" : ""}>
            {f.type === "textarea" ? (
              <textarea className="a-input" value={v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
            ) : f.type === "image" ? (
              <ImageInput value={v[f.name]} onChange={(url) => setV({ ...v, [f.name]: url })} folder="content" />
            ) : (
              <input
                className="a-input"
                inputMode={f.type === "money" ? "decimal" : undefined}
                value={v[f.name]}
                onChange={(e) => setV({ ...v, [f.name]: e.target.value })}
              />
            )}
          </Field>
        ))}
        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <button className="a-btn a-btn-solid" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
          <Status status={status} />
        </div>
      </form>
    </Section>
  );
}
