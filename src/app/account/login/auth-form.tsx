"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createAccount } from "../actions";

type Mode = "signin" | "signup";

/** A path on this site to return to after signing in, or null. */
function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") && !v.startsWith("/account/login") ? v : null;
}

export function AuthForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot, hidden from people

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const supabase = createClient();
    if (!supabase) {
      setMsg({ kind: "info", text: "Accounts switch on once Supabase keys are added to .env.local." });
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        // The account is made on the server, confirmed, so no confirmation email is needed.
        const created = await createAccount({ name, email, password, website });
        if (!created.ok) return setMsg({ kind: "error", text: created.error });
      }
      const { error, data } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) return setMsg({ kind: "error", text: friendlyAuthError(error) });
      await goHome(supabase, data.user.id);
    } catch {
      setMsg({ kind: "error", text: "We could not reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  async function goHome(supabase: NonNullable<ReturnType<typeof createClient>>, userId: string) {
    // Back to where they were going (e.g. checkout), if that is a page of this site.
    if (next) {
      router.push(next);
      router.refresh();
      return;
    }
    // Otherwise admins go straight to the dashboard; everyone else to their account.
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
    router.push(profile?.role === "admin" ? "/admin" : "/account");
    router.refresh();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="mt-12 max-w-md"
    >
      {next?.startsWith("/checkout") && (
        <p className="mb-8 flex items-center gap-3 border-l border-ink bg-mist px-4 py-3 text-[13px]" role="status">
          Sign in or create an account to check out. Your bag is saved.
        </p>
      )}
      <div className="flex gap-8 border-b border-line" role="tablist">
        {(["signin", "signup"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`eyebrow relative pb-4 transition-colors ${mode === m ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
            {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-x-0 -bottom-px h-px bg-ink" />}
          </button>
        ))}
      </div>

      {!configured && (
        <p className="mt-6 border-l border-ink pl-4 text-[13px] text-muted">
          Demo mode: Supabase is not connected yet, so sign in is switched off.
        </p>
      )}

      <form onSubmit={submit} className="relative mt-4 space-y-5">
        <AnimatePresence initial={false}>
          {mode === "signup" && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <Input label="Full name" value={name} onChange={setName} />
            </motion.div>
          )}
        </AnimatePresence>
        <Input label="Email" type="email" value={email} onChange={setEmail} />
        <Input label="Password" type="password" value={password} onChange={setPassword} signup={mode === "signup"} />
        {mode === "signup" && <p className="-mt-3 text-[12px] text-muted">At least 8 characters.</p>}
        {/* Honeypot: invisible to people and screen readers, filled in by bots. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        <AnimatePresence>
          {msg && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role={msg.kind === "error" ? "alert" : "status"}
              className={`text-[13px] ${msg.kind === "error" ? "text-ink" : "text-muted"}`}
            >
              {msg.text}
            </motion.p>
          )}
        </AnimatePresence>
        <button disabled={busy} className="btn btn-solid mt-4 w-full">
          {busy ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
    </motion.div>
  );
}

/** Supabase's messages, in words a shopper can act on. */
function friendlyAuthError(error: { code?: string; message: string }) {
  switch (error.code) {
    case "email_address_invalid":
      return "We can't send mail to that address. Check it's a real inbox you can open (Gmail names, for example, are at least 6 characters).";
    case "user_already_exists":
    case "email_exists":
      return "There's already an account with this email. Sign in instead.";
    case "invalid_credentials":
      return "That email and password don't match.";
    case "email_not_confirmed":
      return "Confirm your email first: open the link we sent you.";
    case "weak_password":
      return "Choose a stronger password (at least 6 characters).";
    case "over_email_send_rate_limit":
      return "Too many emails sent just now. Wait a minute and try again.";
    default:
      return error.message;
  }
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  signup = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  signup?: boolean;
}) {
  return (
    <label className="field">
      <input
        type={type}
        required
        minLength={type === "password" ? (signup ? 8 : 6) : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        autoComplete={type === "password" ? (signup ? "new-password" : "current-password") : type === "email" ? "email" : "name"}
      />
      <span>{label}</span>
    </label>
  );
}
