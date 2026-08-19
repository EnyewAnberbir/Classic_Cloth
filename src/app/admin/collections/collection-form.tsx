"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DangerButton, Status, useAction } from "../_components/client";
import { Field, Section } from "../_components/ui";
import { deleteCollection, saveCollection, type CollectionInput } from "./actions";

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function CollectionForm({ initial }: { initial: CollectionInput }) {
  const router = useRouter();
  const { pending, status, run } = useAction();
  const [c, setC] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const set = <K extends keyof CollectionInput>(k: K, v: CollectionInput[K]) => setC((x) => ({ ...x, [k]: v }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveCollection(c), {
          onOk: (r) => {
            if (!initial.id && r.data) router.replace(`/admin/collections/${r.data.id}`);
          },
        });
      }}
      className="grid max-w-3xl gap-6"
    >
      <Section title="Collection">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name">
            <input
              className="a-input"
              required
              value={c.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (!slugTouched) set("slug", slugify(e.target.value));
              }}
            />
          </Field>
          <Field label="Slug" hint={`/collections/${c.slug || "…"}`}>
            <input
              className="a-input"
              required
              pattern="[a-z0-9-]+"
              value={c.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
            />
          </Field>
          <Field label="Tagline" className="md:col-span-2">
            <input className="a-input" value={c.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <Field label="Description" className="md:col-span-2">
            <textarea className="a-input" value={c.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <Field label="Accent colour">
            <span className="flex gap-2">
              <input type="color" className="h-[42px] w-11 shrink-0 border border-line bg-paper p-1" value={c.accent} onChange={(e) => set("accent", e.target.value)} />
              <input className="a-input" value={c.accent} onChange={(e) => set("accent", e.target.value)} />
            </span>
          </Field>
          <Field label="Order" hint="Lower numbers come first.">
            <input type="number" className="a-input" value={c.sort} onChange={(e) => set("sort", Number(e.target.value))} />
          </Field>
        </div>
      </Section>
      <div className="flex flex-wrap items-center gap-3">
        <button className="a-btn a-btn-solid" disabled={pending}>
          {pending ? "Saving…" : initial.id ? "Save changes" : "Create collection"}
        </button>
        {initial.id && (
          <>
            <Link href={`/collections/${c.slug}`} target="_blank" className="a-btn a-btn-ghost">
              View in store ↗
            </Link>
            <DangerButton
              disabled={pending}
              confirmText={`Delete the ${c.name} collection? This only works when it has no products or looks.`}
              onConfirm={() => run(() => deleteCollection(initial.id!), { onOk: () => router.replace("/admin/collections") })}
            />
          </>
        )}
        <Status status={status} />
      </div>
    </form>
  );
}
