import Link from "next/link";

export function PageHeader({
  eyebrow,
  title,
  back,
  children,
}: {
  eyebrow?: string;
  title: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="eyebrow mb-3 inline-block text-muted hover:text-ink">
            ← {back.label}
          </Link>
        )}
        {eyebrow && <p className="eyebrow text-muted">{eyebrow}</p>}
        <h1 className="mt-2 truncate font-serif text-[clamp(2.2rem,4vw,3.4rem)] leading-none tracking-[-0.02em]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="a-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

export function Section({ title, help, children, aside }: { title: string; help?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="a-card p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium">{title}</h2>
          {help && <p className="mt-1 max-w-xl text-[13px] text-muted">{help}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

const TONES: Record<string, string> = {
  pending: "border-[#d9a441] text-[#7a5200] bg-[#fff8e8]",
  paid: "border-[#7aa7d6] text-[#123e6b] bg-[#eef5fd]",
  shipped: "border-[#9b8fd8] text-[#33267a] bg-[#f3f1fd]",
  fulfilled: "border-[#7cbf98] text-[#0f5132] bg-[#edf8f1]",
  // Delivered, waiting for the customer to confirm: completed's colour, not yet filled.
  delivered: "border-[#7cbf98] text-[#0f5132] bg-paper",
  cancelled: "border-ink/15 text-muted bg-mist",
  active: "border-[#7cbf98] text-[#0f5132] bg-[#edf8f1]",
  archived: "border-ink/15 text-muted bg-mist",
  admin: "border-ink bg-ink text-paper",
  customer: "border-ink/15 text-ink bg-paper",
  featured: "border-ink/20 text-ink bg-paper",
  new: "border-ink/20 text-ink bg-paper",
  low: "border-[#e5a29b] text-[#8a1c12] bg-[#fdf0ef]",
};

export function Badge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <span className={`inline-block border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${TONES[tone] ?? TONES.customer}`}>
      {children}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="a-card px-6 py-14 text-center text-[14px] text-muted">{children}</div>;
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 border-l-2 border-ink bg-paper px-4 py-3 text-[13px]">{children}</div>;
}

/** A thumbnail that never breaks the layout, for local and storage images alike. */
export function Thumb({ src, alt = "", className = "h-12 w-10" }: { src?: string | null; alt?: string; className?: string }) {
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden bg-mist ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- admin previews of any URL, unoptimised on purpose */}
      {src ? <img src={src} alt={alt} className="h-full w-full object-contain mix-blend-multiply" loading="lazy" /> : null}
    </span>
  );
}
