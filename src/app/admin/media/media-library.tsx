"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET, uploadMedia } from "../_components/client";
import { Empty } from "../_components/ui";

const FOLDERS = ["uploads", "products", "looks", "content"];
type Item = { path: string; url: string; size: number; created: string };

export function MediaLibrary() {
  const [folder, setFolder] = useState("uploads");
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async (f: string) => {
    const supabase = createClient();
    if (!supabase) return;
    setError(null);
    const { data, error } = await supabase.storage.from(MEDIA_BUCKET).list(f, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
    if (error) {
      setError(error.message);
      setItems([]);
      return;
    }
    setItems(
      (data ?? [])
        .filter((o) => o.id && !o.name.startsWith("."))
        .map((o) => ({
          path: `${f}/${o.name}`,
          url: supabase.storage.from(MEDIA_BUCKET).getPublicUrl(`${f}/${o.name}`).data.publicUrl,
          size: (o.metadata as { size?: number } | null)?.size ?? 0,
          created: o.created_at ?? "",
        })),
    );
  }, []);

  useEffect(() => {
    // Loading from storage is an external sync, so it belongs in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(folder);
  }, [folder, load]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      for (const f of Array.from(files)) await uploadMedia(f, folder);
      await load(folder);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(path: string) {
    if (!window.confirm("Delete this image? Anything still using its URL will show a gap.")) return;
    const supabase = createClient();
    const { error } = (await supabase?.storage.from(MEDIA_BUCKET).remove([path])) ?? { error: null };
    if (error) setError(error.message);
    else setItems((list) => list?.filter((i) => i.path !== path) ?? null);
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {FOLDERS.map((f) => (
          <button key={f} type="button" onClick={() => setFolder(f)} className={`a-btn ${f === folder ? "a-btn-solid" : "a-btn-ghost"}`}>
            {f}
          </button>
        ))}
        <span className="ml-auto" />
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        <button type="button" className="a-btn a-btn-solid" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Uploading…" : `Upload to ${folder}`}
        </button>
      </div>
      {error && <p className="mb-4 text-[13px] text-[#b42318]">{error}</p>}
      {items === null ? (
        <div className="h-48 animate-pulse bg-mist" />
      ) : items.length === 0 ? (
        <Empty>Nothing in “{folder}” yet.</Empty>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-7">
          {items.map((i) => (
            <figure key={i.path} className="a-card p-2">
              <span className="block aspect-square bg-mist">
                {/* eslint-disable-next-line @next/next/no-img-element -- storage preview */}
                <img src={i.url} alt="" className="h-full w-full object-contain mix-blend-multiply" loading="lazy" />
              </span>
              <figcaption className="mt-2 truncate text-[11px] text-muted" title={i.path}>
                {i.path.split("/").pop()} · {Math.max(1, Math.round(i.size / 1024))} KB
              </figcaption>
              <div className="mt-2 flex gap-1">
                <button
                  type="button"
                  className="a-btn a-btn-ghost flex-1 px-2"
                  onClick={async () => {
                    await navigator.clipboard.writeText(i.url);
                    setCopied(i.path);
                    setTimeout(() => setCopied(null), 1500);
                  }}
                >
                  {copied === i.path ? "Copied" : "Copy URL"}
                </button>
                <button type="button" className="a-btn a-btn-danger px-2" onClick={() => remove(i.path)} aria-label="Delete">
                  ✕
                </button>
              </div>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
