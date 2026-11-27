"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { money, usdOf } from "@/lib/format";
import { OUTFIT_PRICE_ETB, USD_RATE } from "@/lib/pricing";
import type { ColorOption } from "@/lib/types";
import { DangerButton, ImageInput, Status, toList, useAction } from "../_components/client";
import { Field, Section } from "../_components/ui";
import { deleteProduct, saveProduct, setProductActive, type ProductInput } from "./actions";

export const SILHOUETTES = [
  "tee", "hoodie", "jacket", "coat", "shirt", "knit", "pants", "dress", "skirt", "tie", "watch", "shoes", "bag", "jewellery",
] as const;

const SIZE_PRESETS: Record<string, string[]> = {
  "Clothing (his)": ["XS", "S", "M", "L", "XL", "XXL"],
  "Clothing (hers)": ["XS", "S", "M", "L", "XL"],
  Waist: ["28", "30", "32", "34", "36", "38"],
  "Shoes (his)": ["40", "41", "42", "43", "44", "45", "46"],
  "Shoes (hers)": ["36", "37", "38", "39", "40", "41"],
  "One size": ["One size"],
};

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toCents = (s: string) => (s.trim() === "" ? null : Math.round(Number(s.replace(/[^0-9.]/g, "")) * 100));
const fromCents = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(/\.00$/, ""));

/** The USD equivalent of a price being typed, at the fixed rate. */
const priceHint = (s: string) => {
  const c = toCents(s);
  return c == null || Number.isNaN(c)
    ? `In birr. Shown with its USD equivalent at 1 USD = ${USD_RATE} ETB.`
    : `${usdOf(c)} at 1 USD = ${USD_RATE} ETB. A complete look is ${money(OUTFIT_PRICE_ETB.men * 100)} (couples ${money(OUTFIT_PRICE_ETB.couple * 100)}).`;
};

export function ProductForm({
  initial,
  categories,
}: {
  initial: ProductInput;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { pending, status, run, setStatus } = useAction();
  const [p, setP] = useState(initial);
  const [price, setPrice] = useState(fromCents(initial.price_cents));
  const [compare, setCompare] = useState(fromCents(initial.compare_at_cents));
  const [sizes, setSizes] = useState(initial.sizes.join(", "));
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const isNew = !initial.id;

  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setP((x) => ({ ...x, [k]: v }));
  const setColor = (i: number, c: Partial<ColorOption>) =>
    set("colors", p.colors.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const move = <T,>(list: T[], i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };
  const sizeList = toList(sizes);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const price_cents = toCents(price);
    if (price_cents == null || Number.isNaN(price_cents)) {
      setStatus({ kind: "error", text: "Enter a valid price." });
      return;
    }
    const payload: ProductInput = {
      ...p,
      price_cents,
      compare_at_cents: toCents(compare),
      sizes: sizeList,
      tags: toList(tags),
    };
    run(() => saveProduct(payload), {
      onOk: (r) => {
        if (isNew && r.data) router.replace(`/admin/products/${r.data.id}`);
      },
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="grid min-w-0 gap-6">
        <Section title="Details">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name">
              <input
                className="a-input"
                required
                value={p.name}
                onChange={(e) => {
                  set("name", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="Slug" hint={`/products/${p.slug || "…"}`}>
              <input
                className="a-input"
                required
                pattern="[a-z0-9-]+"
                value={p.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="Description" className="md:col-span-2">
              <textarea className="a-input" value={p.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <Field label="Materials" className="md:col-span-2">
              <input className="a-input" value={p.materials} onChange={(e) => set("materials", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title="Pricing">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Price (ETB)" hint={priceHint(price)}>
              <input className="a-input" required inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="2450" />
            </Field>
            <Field label="Compare-at price (ETB)" hint="Shown struck through when higher than the price. Leave empty for none.">
              <input className="a-input" inputMode="decimal" value={compare} onChange={(e) => setCompare(e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section
          title="Colours"
          help="Each colourway with its swatch and photograph. The first colour is shown first in the store."
          aside={
            <button type="button" className="a-btn a-btn-ghost" onClick={() => set("colors", [...p.colors, { name: "", hex: "#151515", image: "" }])}>
              Add colour
            </button>
          }
        >
          <div className="grid gap-4">
            {p.colors.map((c, i) => (
              <div key={i} className="grid gap-3 border border-line p-3 md:grid-cols-[180px_120px_1fr_auto]">
                <Field label="Name">
                  <input className="a-input" value={c.name} onChange={(e) => setColor(i, { name: e.target.value })} placeholder="Navy" />
                </Field>
                <Field label="Swatch">
                  <span className="flex gap-2">
                    <input type="color" className="h-[42px] w-11 shrink-0 cursor-pointer border border-line bg-paper p-1" value={c.hex} onChange={(e) => setColor(i, { hex: e.target.value })} />
                    <input className="a-input" value={c.hex} onChange={(e) => setColor(i, { hex: e.target.value })} />
                  </span>
                </Field>
                <Field label="Photograph">
                  <ImageInput compact value={c.image ?? ""} onChange={(url) => setColor(i, { image: url })} folder="products" />
                </Field>
                <div className="flex items-end gap-1">
                  <button type="button" className="a-btn a-btn-ghost px-2" onClick={() => set("colors", move(p.colors, i, -1))} aria-label="Move up">
                    ↑
                  </button>
                  <button type="button" className="a-btn a-btn-ghost px-2" onClick={() => set("colors", move(p.colors, i, 1))} aria-label="Move down">
                    ↓
                  </button>
                  <button type="button" className="a-btn a-btn-danger px-2" onClick={() => set("colors", p.colors.filter((_, j) => j !== i))} aria-label="Remove colour">
                    ✕
                  </button>
                </div>
              </div>
            ))}
            {p.colors.length === 0 && <p className="text-[13px] text-muted">No colours yet.</p>}
          </div>
        </Section>

        <Section title="Sizes and stock" help="Units in stock for every colour and size.">
          <Field label="Sizes, comma separated">
            <input className="a-input" value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="XS, S, M, L, XL" />
          </Field>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Object.entries(SIZE_PRESETS).map(([label, list]) => (
              <button key={label} type="button" className="border border-line px-2 py-1 text-[11px] text-muted hover:border-ink hover:text-ink" onClick={() => setSizes(list.join(", "))}>
                {label}
              </button>
            ))}
          </div>
          {p.colors.some((c) => c.name.trim()) && sizeList.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Colour</th>
                    {sizeList.map((s) => (
                      <th key={s} className="text-center">
                        {s}
                      </th>
                    ))}
                    <th className="text-right">
                      <button
                        type="button"
                        className="underline-offset-2 hover:underline"
                        onClick={() => {
                          const n = Number(window.prompt("Set every variant to how many units?", "25"));
                          if (Number.isFinite(n) && n >= 0) {
                            const stock: Record<string, number> = {};
                            p.colors.forEach((c) => sizeList.forEach((s) => (stock[`${c.name}|${s}`] = Math.floor(n))));
                            set("stock", stock);
                          }
                        }}
                      >
                        Set all
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {p.colors
                    .filter((c) => c.name.trim())
                    .map((c) => (
                      <tr key={c.name}>
                        <td className="whitespace-nowrap">
                          <span className="mr-2 inline-block h-3 w-3 border border-line align-middle" style={{ background: c.hex }} />
                          {c.name}
                        </td>
                        {sizeList.map((s) => {
                          const key = `${c.name}|${s}`;
                          return (
                            <td key={s} className="text-center">
                              <input
                                type="number"
                                min={0}
                                className="a-input w-16 px-2 py-1 text-center"
                                value={p.stock[key] ?? 0}
                                onChange={(e) => set("stock", { ...p.stock, [key]: Math.max(0, Number(e.target.value) || 0) })}
                              />
                            </td>
                          );
                        })}
                        <td />
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section
          title="Gallery"
          help="Extra photographs, in order. Colour photographs above are shown automatically."
          aside={
            <button type="button" className="a-btn a-btn-ghost" onClick={() => set("images", [...p.images, { url: "", alt: "" }])}>
              Add image
            </button>
          }
        >
          <div className="grid gap-3">
            {p.images.map((img, i) => (
              <div key={i} className="grid gap-3 border border-line p-3 md:grid-cols-[1fr_220px_auto]">
                <ImageInput value={img.url} onChange={(url) => set("images", p.images.map((x, j) => (j === i ? { ...x, url } : x)))} folder="products" />
                <input className="a-input" placeholder="Alt text" value={img.alt} onChange={(e) => set("images", p.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
                <div className="flex items-start gap-1">
                  <button type="button" className="a-btn a-btn-ghost px-2" onClick={() => set("images", move(p.images, i, -1))} aria-label="Move up">
                    ↑
                  </button>
                  <button type="button" className="a-btn a-btn-ghost px-2" onClick={() => set("images", move(p.images, i, 1))} aria-label="Move down">
                    ↓
                  </button>
                  <button type="button" className="a-btn a-btn-danger px-2" onClick={() => set("images", p.images.filter((_, j) => j !== i))} aria-label="Remove image">
                    ✕
                  </button>
                </div>
              </div>
            ))}
            {p.images.length === 0 && <p className="text-[13px] text-muted">No gallery images.</p>}
          </div>
        </Section>
      </div>

      <div className="grid content-start gap-6 xl:sticky xl:top-6 xl:self-start">
        <Section title="Publish">
          <div className="grid gap-3 text-[14px]">
            <Check label="Active: visible in the store" checked={p.is_active} onChange={(v) => set("is_active", v)} />
            <Check label="Featured" checked={p.is_featured} onChange={(v) => set("is_featured", v)} />
            <Check label="Marked as new" checked={p.is_new} onChange={(v) => set("is_new", v)} />
          </div>
          <div className="mt-5 grid gap-2">
            <button className="a-btn a-btn-solid w-full" disabled={pending}>
              {pending ? "Saving…" : isNew ? "Create product" : "Save changes"}
            </button>
            <Status status={status} />
            {!isNew && (
              <Link href={`/products/${p.slug}`} target="_blank" className="a-btn a-btn-ghost w-full">
                View in store ↗
              </Link>
            )}
          </div>
        </Section>

        <Section title="Organisation">
          <div className="grid gap-4">
            <Field label="Collection">
              <select className="a-input" required value={p.category_id} onChange={(e) => set("category_id", e.target.value)}>
                <option value="">Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Kind of piece" hint="Used for drawn art when there is no photograph.">
              <select className="a-input" value={p.silhouette} onChange={(e) => set("silhouette", e.target.value)}>
                {SILHOUETTES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Second piece (sets)">
              <select className="a-input" value={p.pair_silhouette ?? ""} onChange={(e) => set("pair_silhouette", e.target.value || null)}>
                <option value="">None</option>
                {SILHOUETTES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tags, comma separated">
              <input className="a-input" value={tags} onChange={(e) => setTags(e.target.value)} />
            </Field>
          </div>
        </Section>

        {!isNew && (
          <Section title="Danger zone">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="a-btn a-btn-ghost"
                disabled={pending}
                onClick={() => run(() => setProductActive(initial.id!, !p.is_active), { onOk: () => set("is_active", !p.is_active) })}
              >
                {p.is_active ? "Archive" : "Restore"}
              </button>
              <DangerButton
                disabled={pending}
                confirmText={`Delete “${p.name}” for good? Its looks pieces go too. Past orders keep their line items. Archiving is usually better.`}
                onConfirm={() => run(() => deleteProduct(initial.id!), { onOk: () => router.replace("/admin/products") })}
              />
            </div>
          </Section>
        )}
      </div>
    </form>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" className="h-4 w-4 accent-[#0b0b0b]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
