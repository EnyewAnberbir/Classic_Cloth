"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ColorOption } from "@/lib/types";
import { DangerButton, ImageInput, Status, useAction } from "../_components/client";
import { Field, Section } from "../_components/ui";
import { deleteLook, saveLook, type LookInput, type LookPieceInput } from "./actions";

export type PickProduct = { id: string; name: string; slug: string; silhouette: string; colors: ColorOption[]; category: string };

const KIND: Record<string, string> = {
  tee: "Jersey", hoodie: "Jersey", jacket: "Outerwear", coat: "Outerwear", shirt: "Shirting", knit: "Knitwear",
  pants: "Tailoring", dress: "Dresses", skirt: "Skirts", tie: "Neckwear", watch: "Timepiece", shoes: "Footwear",
  bag: "Leather goods", jewellery: "Jewellery",
};
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function LookForm({
  initial,
  categories,
  products,
}: {
  initial: LookInput;
  categories: { id: string; name: string }[];
  products: PickProduct[];
}) {
  const router = useRouter();
  const { pending, status, run } = useAction();
  const [l, setL] = useState(initial);
  const [active, setActive] = useState(0);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const set = <K extends keyof LookInput>(k: K, v: LookInput[K]) => setL((x) => ({ ...x, [k]: v }));
  const setPiece = (i: number, patch: Partial<LookPieceInput>) =>
    set("pieces", l.pieces.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  function chooseProduct(i: number, id: string) {
    const prod = byId.get(id);
    const color = prod?.colors[0];
    setPiece(i, {
      product_id: id,
      color_name: color?.name ?? "",
      image: color?.image ?? l.pieces[i].image,
      kind: prod ? KIND[prod.silhouette] ?? l.pieces[i].kind : l.pieces[i].kind,
      file: l.pieces[i].file || (prod ? prod.silhouette : ""),
    });
  }

  function addPiece() {
    set("pieces", [...l.pieces, { product_id: "", color_name: "", image: "", kind: "", file: "", anchor_x: 0.5, anchor_y: 0.5 }]);
    setActive(l.pieces.length);
  }

  function move(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= l.pieces.length) return;
    const next = [...l.pieces];
    [next[i], next[j]] = [next[j], next[i]];
    set("pieces", next);
    setActive(j);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveLook(l), {
          onOk: (r) => {
            if (!initial.id && r.data) router.replace(`/admin/looks/${r.data.id}`);
          },
        });
      }}
      className="grid gap-6 xl:grid-cols-[1fr_380px]"
    >
      <div className="grid min-w-0 gap-6">
        <Section title="The look">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name">
              <input
                className="a-input"
                required
                value={l.name}
                onChange={(e) => {
                  set("name", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="Slug" hint="Also the folder of its recoloured layers: /showroom/<slug>/tint/">
              <input
                className="a-input"
                required
                pattern="[a-z0-9-]+"
                value={l.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="Room (collection)">
              <select className="a-input" required value={l.category_id} onChange={(e) => set("category_id", e.target.value)}>
                <option value="">Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Number">
                <input className="a-input" value={l.number} onChange={(e) => set("number", e.target.value)} placeholder="24" />
              </Field>
              <Field label="Order">
                <input type="number" className="a-input" value={l.sort} onChange={(e) => set("sort", Number(e.target.value))} />
              </Field>
            </div>
            <Field label="Colour story (tone)">
              <input className="a-input" value={l.tone} onChange={(e) => set("tone", e.target.value)} placeholder="Navy" />
            </Field>
            <label className="flex items-center gap-3 self-end pb-2 text-[14px]">
              <input type="checkbox" className="h-4 w-4 accent-[#0b0b0b]" checked={l.is_active} onChange={(e) => set("is_active", e.target.checked)} />
              Shown in the showroom
            </label>
            <Field label="Mood" className="md:col-span-2">
              <textarea className="a-input" value={l.mood} onChange={(e) => set("mood", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section
          title="Pieces"
          help="Each piece is a catalog product in one of its colours. Select a piece, then click the photograph to place its marker."
          aside={
            <button type="button" className="a-btn a-btn-ghost" onClick={addPiece}>
              Add piece
            </button>
          }
        >
          <div className="grid gap-3">
            {l.pieces.map((p, i) => {
              const prod = byId.get(p.product_id);
              return (
                <div
                  key={i}
                  onClick={() => setActive(i)}
                  className={`grid gap-3 border p-3 md:grid-cols-2 ${active === i ? "border-ink" : "border-line"}`}
                >
                  <Field label={`Piece ${i + 1} · product`}>
                    <select className="a-input" required value={p.product_id} onChange={(e) => chooseProduct(i, e.target.value)}>
                      <option value="">Choose a product…</option>
                      {products.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.category})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Colour worn">
                    <select
                      className="a-input"
                      value={p.color_name}
                      onChange={(e) => {
                        const c = prod?.colors.find((x) => x.name === e.target.value);
                        setPiece(i, { color_name: e.target.value, image: c?.image ?? p.image });
                      }}
                    >
                      {(prod?.colors ?? []).map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      {prod && !prod.colors.some((c) => c.name === p.color_name) && <option value={p.color_name}>{p.color_name || "—"}</option>}
                    </select>
                  </Field>
                  <Field label="Label" hint="Shown above the name, e.g. “Hers · Outerwear”.">
                    <input className="a-input" value={p.kind} onChange={(e) => setPiece(i, { kind: e.target.value })} />
                  </Field>
                  <Field label="Layer file" hint="Name of its recoloured layers, e.g. “sweater”.">
                    <input className="a-input" value={p.file} onChange={(e) => setPiece(i, { file: e.target.value })} />
                  </Field>
                  <Field label="Photograph of the piece" className="md:col-span-2">
                    <ImageInput compact value={p.image} onChange={(url) => setPiece(i, { image: url })} folder="looks" />
                  </Field>
                  <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-2">
                    <span className="text-[12px] text-muted">
                      Marker at {Math.round(p.anchor_x * 100)}% across, {Math.round(p.anchor_y * 100)}% down
                    </span>
                    <span className="flex gap-1">
                      <button type="button" className="a-btn a-btn-ghost px-2" onClick={() => move(i, -1)} aria-label="Move up">
                        ↑
                      </button>
                      <button type="button" className="a-btn a-btn-ghost px-2" onClick={() => move(i, 1)} aria-label="Move down">
                        ↓
                      </button>
                      <button
                        type="button"
                        className="a-btn a-btn-danger px-2"
                        aria-label="Remove piece"
                        onClick={(e) => {
                          e.stopPropagation();
                          set("pieces", l.pieces.filter((_, j) => j !== i));
                          setActive(0);
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  </div>
                </div>
              );
            })}
            {l.pieces.length === 0 && <p className="text-[13px] text-muted">No pieces yet.</p>}
          </div>
        </Section>
      </div>

      <div className="grid content-start gap-6 xl:sticky xl:top-6 xl:self-start">
        <Section title="Photograph">
          <ImageInput value={l.model_image} onChange={(url) => set("model_image", url)} folder="looks" />
          {l.model_image && (
            <div
              className="relative mx-auto mt-4 w-full max-w-[300px] cursor-crosshair select-none bg-mist"
              style={{ aspectRatio: `${l.width} / ${l.height}` }}
              onClick={(e) => {
                if (!l.pieces[active]) return;
                const r = e.currentTarget.getBoundingClientRect();
                setPiece(active, {
                  anchor_x: Number(((e.clientX - r.left) / r.width).toFixed(4)),
                  anchor_y: Number(((e.clientY - r.top) / r.height).toFixed(4)),
                });
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- editor preview */}
              <img
                src={l.model_image}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full object-contain mix-blend-multiply"
                onLoad={(e) => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                  if (w && h && (w !== l.width || h !== l.height)) setL((x) => ({ ...x, width: w, height: h }));
                }}
              />
              {l.pieces.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActive(i);
                  }}
                  className={`absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-[10px] font-medium ${
                    active === i ? "border-paper bg-ink text-paper" : "border-ink bg-paper text-ink"
                  }`}
                  style={{ left: `${p.anchor_x * 100}%`, top: `${p.anchor_y * 100}%` }}
                  aria-label={`Piece ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
          <p className="mt-3 text-[12px] text-muted">
            {l.width} × {l.height} px, read from the image.
          </p>
        </Section>

        <Section title="Publish">
          <div className="grid gap-2">
            <button className="a-btn a-btn-solid w-full" disabled={pending}>
              {pending ? "Saving…" : initial.id ? "Save look" : "Create look"}
            </button>
            <Status status={status} />
            {initial.id && (
              <>
                <Link href="/showroom" target="_blank" className="a-btn a-btn-ghost w-full">
                  View showroom ↗
                </Link>
                <DangerButton
                  disabled={pending}
                  confirmText={`Delete the look “${l.name}”? Its products stay in the catalog.`}
                  onConfirm={() => run(() => deleteLook(initial.id!), { onOk: () => router.replace("/admin/looks") })}
                />
              </>
            )}
          </div>
        </Section>
      </div>
    </form>
  );
}
