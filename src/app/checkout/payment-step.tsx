"use client";

import { AnimatePresence, motion } from "motion/react";
import { money, usd } from "@/lib/format";
import { USD_RATE } from "@/lib/pricing";
import { useSettings } from "@/components/settings/settings-provider";

/*
 * The payment step. This is the interface only: no provider is connected yet, so
 * nothing is charged and card details never leave this component (they are not
 * sent to the server). When Stripe is connected, its Payment Element replaces the
 * card fields; Telebirr and CBE get their own server-side requests.
 */

const EASE = [0.16, 1, 0.3, 1] as const;

export type PaymentMethod = "card" | "telebirr" | "cbe";
export type CbeOption = "cbebirr" | "transfer";

export type PaymentState = {
  method: PaymentMethod;
  card: { number: string; name: string; expiry: string; cvc: string };
  telebirrPhone: string;
  cbeOption: CbeOption;
  cbePhone: string;
  cbeReference: string;
};

export const initialPayment: PaymentState = {
  method: "card",
  card: { number: "", name: "", expiry: "", cvc: "" },
  telebirrPhone: "",
  cbeOption: "cbebirr",
  cbePhone: "",
  cbeReference: "",
};

/* ───────────────────────── validation ───────────────────────── */

type Brand = "visa" | "mastercard" | "amex" | null;

export function cardBrand(number: string): Brand {
  const n = number.replace(/\D/g, "");
  if (/^4/.test(n)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(n)) return "mastercard";
  if (/^3[47]/.test(n)) return "amex";
  return null;
}

function luhn(n: string) {
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return n.length >= 12 && sum % 10 === 0;
}

const ET_PHONE = /^(?:\+?251|0)?(9|7)\d{8}$/;

/** Returns an error to show, or null when the chosen method is complete. */
export function validatePayment(p: PaymentState): string | null {
  if (p.method === "card") {
    const n = p.card.number.replace(/\D/g, "");
    if (!luhn(n)) return "Check the card number.";
    if (!p.card.name.trim()) return "Enter the name on the card.";
    const m = p.card.expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
    if (!m) return "Enter the expiry date as MM/YY.";
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const now = new Date();
    if (month < 1 || month > 12 || year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
      return "This card has expired.";
    }
    const cvcLength = cardBrand(n) === "amex" ? 4 : 3;
    if (p.card.cvc.length !== cvcLength) return `Enter the ${cvcLength}-digit security code.`;
    return null;
  }
  if (p.method === "telebirr") {
    return ET_PHONE.test(p.telebirrPhone.replace(/[\s-]/g, "")) ? null : "Enter the phone number of your Telebirr account, e.g. 09 12 34 56 78.";
  }
  if (p.cbeOption === "cbebirr") {
    return ET_PHONE.test(p.cbePhone.replace(/[\s-]/g, "")) ? null : "Enter the phone number of your CBE Birr account.";
  }
  return null;
}

/** What the order records about the payment: never card numbers. */
export function paymentSummary(p: PaymentState): { method: string; [k: string]: string } {
  if (p.method === "card") {
    const n = p.card.number.replace(/\D/g, "");
    return { method: "card", provider: "stripe", brand: cardBrand(n) ?? "card", last4: n.slice(-4) };
  }
  if (p.method === "telebirr") return { method: "telebirr", phone: p.telebirrPhone.replace(/[\s-]/g, "") };
  return p.cbeOption === "cbebirr"
    ? { method: "cbe", option: "cbebirr", phone: p.cbePhone.replace(/[\s-]/g, "") }
    : { method: "cbe", option: "transfer", reference: p.cbeReference.trim() };
}

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  card: "Credit or debit card",
  telebirr: "Telebirr",
  cbe: "CBE",
};

/* ───────────────────────── formatting ───────────────────────── */

function formatCardNumber(v: string) {
  const n = v.replace(/\D/g, "");
  if (cardBrand(n) === "amex") {
    const d = n.slice(0, 15);
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(" ");
  }
  return n.slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(v: string, prev: string) {
  const n = v.replace(/\D/g, "").slice(0, 4);
  // Let backspace remove the slash naturally.
  if (v.length < prev.length && prev.endsWith("/")) return n.slice(0, 1);
  if (n.length >= 3) return `${n.slice(0, 2)}/${n.slice(2)}`;
  if (n.length === 2) return `${n}/`;
  return n;
}

function formatPhone(v: string) {
  return v.replace(/[^\d+]/g, "").slice(0, 13);
}

/* ───────────────────────── component ───────────────────────── */

export function PaymentStep({
  value,
  onChange,
  total,
  totalUsd,
}: {
  value: PaymentState;
  onChange: (p: PaymentState) => void;
  /** The order total in santim (ETB). Telebirr and CBE are paid in birr. */
  total: number;
  /** The same total in USD cents, at the fixed rate. Cards are charged in dollars. */
  totalUsd: number;
}) {
  const set = (patch: Partial<PaymentState>) => onChange({ ...value, ...patch });
  const setCard = (patch: Partial<PaymentState["card"]>) => onChange({ ...value, card: { ...value.card, ...patch } });

  return (
    <div className="grid gap-6">
      <fieldset>
        <legend className="eyebrow mb-4 text-muted">How would you like to pay?</legend>
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
          <MethodTile
            active={value.method === "card"}
            onSelect={() => set({ method: "card" })}
            title="Card"
            sub="Visa · Mastercard · Amex"
            mark={<CardsMark />}
          />
          <MethodTile
            active={value.method === "telebirr"}
            onSelect={() => set({ method: "telebirr" })}
            title="Telebirr"
            sub="Pay from your wallet"
            mark={<Wordmark text="tele" accent="birr" color="#0a8fd1" />}
          />
          <MethodTile
            active={value.method === "cbe"}
            onSelect={() => set({ method: "cbe" })}
            title="CBE"
            sub="CBE Birr or bank transfer"
            mark={<Wordmark text="CBE" color="#5b2a86" />}
          />
        </div>
      </fieldset>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={value.method}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {value.method === "card" && <CardPanel card={value.card} setCard={setCard} total={total} totalUsd={totalUsd} />}
          {value.method === "telebirr" && (
            <WalletPanel
              title="Pay with Telebirr"
              color="#0a8fd1"
              steps={[
                "Enter the phone number of your Telebirr account.",
                `Approve the request for ${money(total)} in the Telebirr app or with the USSD prompt.`,
                "Your order is confirmed as soon as the payment arrives.",
              ]}
            >
              <PhoneField label="Telebirr phone number" value={value.telebirrPhone} onChange={(v) => set({ telebirrPhone: v })} />
            </WalletPanel>
          )}
          {value.method === "cbe" && (
            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-px border border-line bg-line" role="radiogroup" aria-label="CBE option">
                {(
                  [
                    ["cbebirr", "CBE Birr", "Mobile wallet"],
                    ["transfer", "Bank transfer", "CBE account or mobile banking"],
                  ] as const
                ).map(([key, title, sub]) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={value.cbeOption === key}
                    onClick={() => set({ cbeOption: key })}
                    className={`px-5 py-4 text-left transition-colors ${value.cbeOption === key ? "bg-ink text-paper" : "bg-paper hover:bg-mist"}`}
                  >
                    <span className="block text-[14px]">{title}</span>
                    <span className={`mt-0.5 block text-[12px] ${value.cbeOption === key ? "text-paper/70" : "text-muted"}`}>{sub}</span>
                  </button>
                ))}
              </div>
              {value.cbeOption === "cbebirr" ? (
                <WalletPanel
                  title="Pay with CBE Birr"
                  color="#5b2a86"
                  steps={[
                    "Enter the phone number of your CBE Birr account.",
                    `Confirm the payment of ${money(total)} with your CBE Birr PIN.`,
                    "Your order is confirmed as soon as the payment arrives.",
                  ]}
                >
                  <PhoneField label="CBE Birr phone number" value={value.cbePhone} onChange={(v) => set({ cbePhone: v })} />
                </WalletPanel>
              ) : (
                <TransferPanel total={total} reference={value.cbeReference} onReference={(v) => set({ cbeReference: v })} />
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <p className="flex items-center gap-2 text-[12px] text-muted">
        <LockIcon />
        Test mode: payments are not processed yet. Placing the order saves it as pending.
      </p>
    </div>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

function MethodTile({
  active,
  onSelect,
  title,
  sub,
  mark,
}: {
  active: boolean;
  onSelect: () => void;
  title: string;
  sub: string;
  mark: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={`group relative flex flex-col items-start gap-4 border p-4 text-left transition-[border-color,box-shadow] duration-300 ${
        active ? "border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-line hover:border-ink/40"
      }`}
    >
      <span className="flex w-full items-center justify-between">
        <span className="flex h-7 items-center">{mark}</span>
        <span
          aria-hidden
          className={`grid h-4 w-4 place-items-center rounded-full border transition-colors ${active ? "border-ink" : "border-ink/25"}`}
        >
          <motion.span className="h-2 w-2 rounded-full bg-ink" initial={false} animate={{ scale: active ? 1 : 0 }} transition={{ duration: 0.3, ease: EASE }} />
        </span>
      </span>
      <span>
        <span className="block text-[14px] font-medium">{title}</span>
        <span className="mt-0.5 block text-[12px] text-muted">{sub}</span>
      </span>
    </button>
  );
}

function CardPanel({
  card,
  setCard,
  total,
  totalUsd,
}: {
  card: PaymentState["card"];
  setCard: (p: Partial<PaymentState["card"]>) => void;
  total: number;
  totalUsd: number;
}) {
  const brand = cardBrand(card.number);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_260px] md:items-start">
      <div className="grid gap-6">
        <div className="relative">
          <label className="field">
            <input
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder=" "
              value={card.number}
              onChange={(e) => setCard({ number: formatCardNumber(e.target.value) })}
              className="pr-36"
            />
            <span>Card number</span>
          </label>
          <div className="pointer-events-none absolute right-0 top-[1.6rem] flex gap-1" aria-hidden>
            {(["visa", "mastercard", "amex"] as const).map((b) => (
              <BrandBadge key={b} brand={b} dim={Boolean(brand) && brand !== b} />
            ))}
          </div>
        </div>
        <label className="field">
          <input autoComplete="cc-name" placeholder=" " value={card.name} onChange={(e) => setCard({ name: e.target.value })} />
          <span>Name on card</span>
        </label>
        <div className="grid grid-cols-2 gap-6">
          <label className="field">
            <input
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder=" "
              value={card.expiry}
              onChange={(e) => setCard({ expiry: formatExpiry(e.target.value, card.expiry) })}
            />
            <span>Expiry (MM/YY)</span>
          </label>
          <label className="field">
            <input
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder=" "
              value={card.cvc}
              onChange={(e) => setCard({ cvc: e.target.value.replace(/\D/g, "").slice(0, brand === "amex" ? 4 : 3) })}
            />
            <span>Security code</span>
          </label>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-y border-line py-3 text-[13px]">
          <span className="text-muted">Charged in US dollars</span>
          <span className="tabular-nums">
            <span className="font-medium">{usd(totalUsd)}</span>
            <span className="ml-2 text-[12px] text-muted">
              {money(total)} at 1 USD = {USD_RATE} ETB
            </span>
          </span>
        </div>
        <p className="flex items-center gap-2 text-[12px] text-muted">
          Secured by <span className="font-semibold tracking-tight text-ink">stripe</span>. Card details are encrypted and never stored by us.
        </p>
      </div>
      <CardPreview card={card} brand={brand} />
    </div>
  );
}

/** A live preview of the card being typed. */
function CardPreview({ card, brand }: { card: PaymentState["card"]; brand: Brand }) {
  const digits = card.number.replace(/\s/g, "");
  const shown = (brand === "amex" ? "•••• •••••• •••••" : "•••• •••• •••• ••••")
    .split("")
    .reduce(
      (acc, ch) => {
        if (ch === "•") {
          acc.out += digits[acc.i] ?? "•";
          acc.i += 1;
        } else acc.out += ch;
        return acc;
      },
      { out: "", i: 0 },
    ).out;

  return (
    <motion.div
      aria-hidden
      className="relative hidden aspect-[1.586] w-full overflow-hidden rounded-[14px] p-5 text-paper shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)] md:block"
      animate={{
        background:
          brand === "visa"
            ? "linear-gradient(135deg,#1a1f71 0%,#0b0b0b 100%)"
            : brand === "mastercard"
              ? "linear-gradient(135deg,#2b2b2b 0%,#0b0b0b 100%)"
              : brand === "amex"
                ? "linear-gradient(135deg,#1f6f8b 0%,#0b0b0b 100%)"
                : "linear-gradient(135deg,#3a3a3a 0%,#0b0b0b 100%)",
      }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <div className="absolute -right-10 -top-16 h-44 w-44 rounded-full bg-white/[0.06]" />
      <div className="absolute -bottom-20 -left-8 h-48 w-48 rounded-full bg-white/[0.04]" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className="h-7 w-9 rounded-[5px] bg-gradient-to-br from-[#e9d18f] to-[#b8964a]" />
          <span className="text-[13px] font-semibold">{brand ? <BrandBadge brand={brand} onDark /> : null}</span>
        </div>
        <p className="font-mono text-[15px] tracking-[0.12em]">{shown}</p>
        <div className="flex items-end justify-between gap-3 text-[10px] uppercase tracking-[0.16em]">
          <span className="min-w-0">
            <span className="block text-paper/50">Card holder</span>
            <span className="block truncate text-[12px]">{card.name || "Your name"}</span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block text-paper/50">Expires</span>
            <span className="block text-[12px]">{card.expiry || "MM/YY"}</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function WalletPanel({ title, color, steps, children }: { title: string; color: string; steps: string[]; children: React.ReactNode }) {
  return (
    <div className="border border-line">
      <div className="h-1" style={{ background: color }} />
      <div className="grid gap-6 p-6 md:grid-cols-[1fr_1fr] md:gap-8">
        <div>
          <p className="font-serif text-2xl leading-tight">{title}</p>
          <ol className="mt-4 space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-[13px] leading-relaxed text-muted">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-medium text-paper" style={{ background: color }}>
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <div className="self-center">{children}</div>
      </div>
    </div>
  );
}

function TransferPanel({ total, reference, onReference }: { total: number; reference: string; onReference: (v: string) => void }) {
  const { payments } = useSettings();
  const rows = [
    ["Bank", "Commercial Bank of Ethiopia"],
    ["Account name", payments.cbe_account_name],
    ["Account number", payments.cbe_account_number],
    ["Amount", money(total)],
  ];
  return (
    <div className="border border-line">
      <div className="h-1 bg-[#5b2a86]" />
      <div className="p-6">
        <p className="font-serif text-2xl leading-tight">Transfer from your CBE account</p>
        <p className="mt-2 text-[13px] text-muted">
          Send the amount below by CBE mobile banking or at a branch, with your order number as the reference. We ship once it arrives.
        </p>
        <dl className="mt-5 divide-y divide-line border-y border-line text-[13px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <label className="field mt-4">
          <input placeholder=" " value={reference} onChange={(e) => onReference(e.target.value.slice(0, 40))} />
          <span>Transaction reference (optional, if already paid)</span>
        </label>
      </div>
    </div>
  );
}

function PhoneField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="field">
        <input type="tel" inputMode="tel" autoComplete="tel" placeholder=" " value={value} onChange={(e) => onChange(formatPhone(e.target.value))} />
        <span>{label}</span>
      </label>
      <p className="mt-2 text-[12px] text-muted">Ethiopian number, e.g. 0912 345 678 or +251 912 345 678</p>
    </div>
  );
}

/* ───────────────────────── marks ───────────────────────── */

function BrandBadge({ brand, dim = false, onDark = false }: { brand: Exclude<Brand, null>; dim?: boolean; onDark?: boolean }) {
  const base = `inline-flex h-5 items-center rounded-[3px] px-1.5 text-[9px] font-bold tracking-wide transition-opacity duration-300 ${dim ? "opacity-25" : "opacity-100"}`;
  if (brand === "visa") {
    return <span className={`${base} ${onDark ? "text-paper" : "bg-[#1a1f71] text-white"} italic`}>VISA</span>;
  }
  if (brand === "amex") {
    return <span className={`${base} ${onDark ? "text-paper" : "bg-[#1f6f8b] text-white"}`}>AMEX</span>;
  }
  return (
    <span className={`${base} ${onDark ? "" : "bg-[#f4f4f2]"} gap-0`}>
      <span className="h-3 w-3 rounded-full bg-[#eb001b]" />
      <span className="-ml-1.5 h-3 w-3 rounded-full bg-[#f79e1b] mix-blend-multiply" />
    </span>
  );
}

function CardsMark() {
  return (
    <span className="flex gap-1">
      <BrandBadge brand="visa" />
      <BrandBadge brand="mastercard" />
      <BrandBadge brand="amex" />
    </span>
  );
}

function Wordmark({ text, accent, color }: { text: string; accent?: string; color: string }) {
  return (
    <span className="text-[17px] font-semibold leading-none tracking-tight" style={{ color }}>
      {text}
      {accent && <span className="font-bold">{accent}</span>}
    </span>
  );
}

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="4" y="11" width="16" height="10" rx="1.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
