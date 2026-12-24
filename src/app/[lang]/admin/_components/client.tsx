"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ActionResult } from "@/lib/admin";

export const MEDIA_BUCKET = "media";

/** Uploads a file to the public media bucket and returns its URL. */
export async function uploadMedia(file: File, folder = "uploads"): Promise<string> {
  const supabase = createClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Images must be under 10 MB.");
  const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "image";
  const path = `${folder}/${Date.now().toString(36)}-${base}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    throw new Error(
      /bucket not found/i.test(error.message)
        ? "The media bucket is missing. Run the admin migration in Supabase."
        : error.message,
    );
  }
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** A URL field with an upload button and a preview. Accepts site paths (/showroom/…) or full URLs. */
export function ImageInput({
  value,
  onChange,
  folder,
  placeholder = "/showroom/… or https://…",
  compact = false,
}: {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  compact?: boolean;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadMedia(f, folder));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div className="flex items-start gap-3">
      <span className={`relative shrink-0 overflow-hidden border border-line bg-mist ${compact ? "h-11 w-9" : "h-20 w-16"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- preview of any URL */}
        {value ? <img src={value} alt="" className="h-full w-full object-contain mix-blend-multiply" /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex gap-2">
          <input className="a-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
          <button type="button" className="a-btn a-btn-ghost" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? "Uploading…" : "Upload"}
          </button>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        {error && <p className="mt-1 text-[12px] text-[#b42318]">{error}</p>}
      </div>
    </div>
  );
}

/** Runs a server action, shows its outcome, and refreshes the page data. */
export function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function run<T>(action: () => Promise<ActionResult<T>>, opts: { onOk?: (r: ActionResult<T> & { ok: true }) => void; okText?: string } = {}) {
    setStatus(null);
    start(async () => {
      const r = await action();
      if (r.ok) {
        setStatus({ kind: "ok", text: r.message ?? opts.okText ?? "Saved." });
        opts.onOk?.(r);
        router.refresh();
      } else {
        setStatus({ kind: "error", text: r.error });
      }
    });
  }
  return { pending, status, run, setStatus };
}

export function Status({ status }: { status: { kind: "ok" | "error"; text: string } | null }) {
  if (!status) return null;
  return (
    <p role={status.kind === "error" ? "alert" : "status"} className={`text-[13px] ${status.kind === "error" ? "text-[#b42318]" : "text-[#0f5132]"}`}>
      {status.text}
    </p>
  );
}

/** A delete button that asks first. */
export function DangerButton({
  label = "Delete",
  confirmText,
  onConfirm,
  disabled,
}: {
  label?: string;
  confirmText: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="a-btn a-btn-danger"
      disabled={disabled}
      onClick={() => {
        if (window.confirm(confirmText)) onConfirm();
      }}
    >
      {label}
    </button>
  );
}

/** Comma separated list <-> array. */
export const toList = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
