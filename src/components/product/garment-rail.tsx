"use client";

import Link from "next/link";
import { AnimatePresence, animate, motion, useInView, useMotionValue, type MotionValue } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dualMoney, money } from "@/lib/format";
import { lineUsdCents } from "@/lib/pricing";
import type { CartLine, ColorOption, Product, Silhouette } from "@/lib/types";
import { cart } from "@/components/cart/cart-store";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";
import { Price } from "./price";
import { ProductVisual, photoFor } from "./product-visual";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Pieces that hang well from a hook; trousers, shoes and accessories stay in the grid. */
const HANGS = new Set<Silhouette>(["coat", "jacket", "hoodie", "knit", "shirt", "tee", "dress"]);
/** At most this many pieces on the rail; with fewer than MIN there is no rail. */
const MAX = 12;
const MIN = 5;
/** The narrowest slot a piece gets before the rail scrolls sideways, px. */
const SLOT_MIN = 112;
/** The rail's height at its ends, and how far it sags at the middle, px. */
const RAIL_Y = 18;
const SAG = 14;
const RAIL_H = RAIL_Y + SAG + 12;
/** The hook: its height, and where the rail crosses its curl, px. */
const HOOK_H = 34;
const HOOK_RAIL = 7;

const pad = (n: number) => String(n).padStart(2, "0");
const round = (n: number) => Math.round(n * 100) / 100;
/** Height of the rail at `t` along it (0 to 1): the same parabola the SVG curve draws. */
const railY = (t: number) => RAIL_Y + 4 * SAG * t * (1 - t);

/**
 * Gives a hanging piece a push: a damped swing about its hook. A positive
 * impulse (degrees a second) sends the hem left first.
 */
function push(rotate: MotionValue<number>, impulse: number) {
  animate(rotate, 0, {
    type: "spring",
    velocity: rotate.getVelocity() + impulse,
    stiffness: 110,
    damping: 5,
    restDelta: 0.01,
  });
}

type Line = Omit<CartLine, "key" | "quantity">;

/*
 * The rail: the collection's garments hang from one long, slightly sagging bar.
 * Pointing at a piece brings it forward and sets it swinging, while the rest
 * fall back to grey; opening it lifts it off its hook into a quick view, and
 * adding it to the bag hangs it back up before the bag opens. No canvas, no
 * WebGL: an SVG rail and transforms about each hook.
 */
export function GarmentRail({ products, title = "On the rail" }: { products: Product[]; title?: string }) {
  const reduce = usePrefersReducedMotion();
  const pieces = useMemo(
    () => products.filter((p) => HANGS.has(p.silhouette) && !p.pairSilhouette).slice(0, MAX),
    [products],
  );
  const n = pieces.length;

  const [hot, setHot] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  // Colours chosen in the quick view; the piece goes back on the rail in it.
  const [chosen, setChosen] = useState<Record<string, ColorOption>>({});
  const [landed, setLanded] = useState<{ id: string; n: number } | null>(null);
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useRef<HTMLDivElement>(null);
  const inView = useInView(track, { once: true, margin: "0px 0px -12% 0px" });
  const shown = inView || reduce;

  if (n < MIN) return null;

  const colorOf = (p: Product) => chosen[p.id] ?? p.colors[0];
  const focus = hot === null ? null : pieces[hot];
  const selected = open === null ? null : pieces[open];

  return (
    <section aria-label={title} className="relative -mx-5 mb-14 md:-mx-10 md:mb-20">
      <div className="flex items-baseline justify-between px-5 md:px-10">
        <p className="eyebrow">{title}</p>
        <p className="eyebrow tabular-nums text-muted">{pad(n)} pieces</p>
      </div>

      <div className="mt-6 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div ref={track} className="relative px-5 pb-16 md:px-10" style={{ minWidth: n * SLOT_MIN }}>
          {/* The bar itself: a quadratic curve, so its height at any point is railY(t). */}
          <motion.svg
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 w-full"
            style={{ height: RAIL_H }}
            viewBox={`0 0 1000 ${RAIL_H}`}
            preserveAspectRatio="none"
            initial={false}
            animate={{ clipPath: shown ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)" }}
            transition={{ duration: reduce ? 0 : 1.4, ease: EASE }}
          >
            <path
              d={`M0 ${RAIL_Y + 1.2} Q500 ${RAIL_Y + 1.2 + 2 * SAG} 1000 ${RAIL_Y + 1.2}`}
              fill="none"
              stroke="rgb(11 11 11 / 0.1)"
              strokeWidth={3}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={`M0 ${RAIL_Y} Q500 ${RAIL_Y + 2 * SAG} 1000 ${RAIL_Y}`}
              fill="none"
              stroke="#cfcfcb"
              strokeWidth={3.5}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={`M0 ${RAIL_Y - 0.9} Q500 ${RAIL_Y - 0.9 + 2 * SAG} 1000 ${RAIL_Y - 0.9}`}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.9}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          </motion.svg>

          <ul
            className="relative grid"
            style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
            onPointerLeave={() => setHot(null)}
          >
            {pieces.map((p, i) => {
              const d = hot === null ? 0 : i - hot;
              // Neighbours step aside along the rail to make room for the piece in front.
              const shift = d === 0 || Math.abs(d) > 2 ? 0 : Math.sign(d) * (Math.abs(d) === 1 ? 1 : 0.45);
              return (
                <RailPiece
                  key={p.id}
                  product={p}
                  color={colorOf(p)}
                  index={i}
                  count={n}
                  shown={shown}
                  hot={hot === i}
                  dim={hot !== null && hot !== i}
                  shift={shift}
                  hidden={open === i}
                  landing={landed?.id === p.id ? landed.n : 0}
                  boxRef={(el) => {
                    boxes.current[i] = el;
                  }}
                  buttonRef={(el) => {
                    buttons.current[i] = el;
                  }}
                  onHot={(on) => setHot((h) => (on ? i : h === i ? null : h))}
                  onOpen={() => {
                    setHot(null);
                    setOpen(i);
                  }}
                />
              );
            })}
          </ul>
        </div>
      </div>

      {/* The piece in front, or how to use the rail */}
      <div className="-mt-3 flex min-h-[3rem] items-end justify-between gap-6 px-5 md:px-10">
        <AnimatePresence mode="wait" initial={false}>
          {focus ? (
            <motion.div
              key={focus.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <p className="text-[14px]">{focus.name}</p>
              <p className="mt-1 text-[13px] text-muted">
                <Price santim={focus.priceCents} />
              </p>
            </motion.div>
          ) : (
            <motion.p
              key="hint"
              className="eyebrow text-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="[@media(hover:none)]:hidden">Hover a piece · Click to look closer</span>
              <span className="hidden [@media(hover:none)]:inline">Tap a piece to look closer</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {selected && open !== null && (
        <QuickView
          key={selected.id}
          product={selected}
          index={open}
          total={n}
          color={colorOf(selected)}
          onColor={(c) => setChosen((m) => ({ ...m, [selected.id]: c }))}
          getSource={() => boxes.current[open]?.getBoundingClientRect() ?? null}
          onClosed={(line) => {
            const i = open;
            setOpen(null);
            setLanded((l) => ({ id: selected.id, n: (l?.n ?? 0) + 1 }));
            requestAnimationFrame(() => buttons.current[i]?.focus({ preventScroll: true }));
            // Once the piece is back on its hook, it drops off it into the bag.
            if (line) cart.add(line, 1, boxes.current[i]);
          }}
        />
      )}
    </section>
  );
}

/* ───────────────────────────── a piece on the rail ───────────────────────────── */

function RailPiece({
  product,
  color,
  index,
  count,
  shown,
  hot,
  dim,
  shift,
  hidden,
  landing,
  boxRef,
  buttonRef,
  onHot,
  onOpen,
}: {
  product: Product;
  color: ColorOption;
  index: number;
  count: number;
  shown: boolean;
  hot: boolean;
  dim: boolean;
  /** Sideways step along the rail, in widths of the piece; negative is left. */
  shift: number;
  /** Lifted off into the quick view: the hook stays, the garment goes. */
  hidden: boolean;
  /** Bumped each time the piece is hung back up. */
  landing: number;
  boxRef: (el: HTMLDivElement | null) => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onHot: (on: boolean) => void;
  onOpen: () => void;
}) {
  const reduce = usePrefersReducedMotion();
  const rotate = useMotionValue(0);
  const top = round(railY((index + 0.5) / count) - HOOK_RAIL);
  const src = photoFor(product, color);

  // Each piece lands on the rail with a little sway as the rail comes into view.
  useEffect(() => {
    if (!shown || reduce) return;
    const id = setTimeout(() => push(rotate, index % 2 ? 26 : -26), 420 + index * 55);
    return () => clearTimeout(id);
  }, [shown, reduce, rotate, index]);

  // Hung back up after the quick view.
  useEffect(() => {
    if (landing && !reduce) push(rotate, 70);
  }, [landing, reduce, rotate]);

  return (
    <li className="flex justify-center" style={{ paddingTop: top }}>
      {/* `photo` (multiply) sits on the outermost moving layer, so the white of each photograph drops away against the page. */}
      <motion.div
        className="photo relative w-[92%]"
        style={{ zIndex: hot ? 2 : 1 }}
        initial={false}
        animate={{ y: shown ? 0 : -40, opacity: shown ? 1 : 0 }}
        transition={{
          y: { type: "spring", stiffness: 150, damping: 15, delay: reduce ? 0 : index * 0.055 },
          opacity: { duration: 0.5, delay: reduce ? 0 : index * 0.055 },
        }}
      >
        <motion.div
          style={{ rotate, originX: 0.5, originY: 0 }}
          initial={false}
          animate={{
            scale: hot ? 1.3 : 1,
            x: `${shift * 16}%`,
            opacity: dim ? 0.34 : 1,
            filter: dim ? "grayscale(1)" : "grayscale(0)",
          }}
          transition={{ duration: reduce ? 0 : 0.7, ease: EASE }}
        >
          <button
            ref={buttonRef}
            type="button"
            data-cursor="View"
            aria-label={`${product.name}, ${money(product.priceCents)}. Look closer`}
            className="relative block w-full outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink"
            style={{ paddingTop: HOOK_H - 6 }}
            onPointerEnter={(e) => {
              if (e.pointerType === "touch") return;
              onHot(true);
              if (reduce) return;
              // Swing away from the side the pointer came in on.
              const r = e.currentTarget.getBoundingClientRect();
              push(rotate, e.clientX < r.left + r.width / 2 ? -45 : 45);
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) onHot(true);
            }}
            onBlur={() => onHot(false)}
            onClick={onOpen}
          >
            <Hook className="absolute left-1/2 top-0 -translate-x-1/2" />
            {/* The tag leaves with its piece and comes back once the piece is hung up again. */}
            <motion.span
              className="pointer-events-none absolute inset-0 z-10"
              initial={false}
              animate={{ opacity: hidden ? 0 : 1 }}
              transition={{ duration: hidden ? 0.15 : 0.5, delay: hidden ? 0 : 0.25 }}
            >
              <Tag price={product.priceCents} />
            </motion.span>
            <div
              ref={boxRef}
              className="relative aspect-[4/5] w-full"
              style={{ visibility: hidden ? "hidden" : "visible" }}
            >
              <ProductVisual
                src={src}
                alt={product.name}
                silhouette={product.silhouette}
                hex={color.hex}
                idPrefix={`rail-${product.slug}-${color.name}`}
                sizes="(max-width: 768px) 36vw, 13vw"
                className="object-top"
              />
            </div>
          </button>
        </motion.div>
      </motion.div>
    </li>
  );
}

/** A wire hook: the curl goes over the rail, the neck down into the collar. */
function Hook({ className = "", height = HOOK_H }: { className?: string; height?: number }) {
  return (
    <svg aria-hidden width={18} height={height} viewBox={`0 0 18 ${height}`} className={`pointer-events-none ${className}`}>
      <path
        d={`M9 ${height} L9 16 C9 12.5 14 12 14 7 C14 3.5 11.8 1 9 1 C6.2 1 4 3.2 4 6`}
        fill="none"
        stroke="#2a2a28"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The price tag, tied on below the hook. */
function Tag({ price }: { price: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-[15px] z-10 origin-top-left rotate-[9deg]">
      <span className="absolute left-0 top-0 h-[13px] w-px origin-top -rotate-45 bg-ink/40" />
      <span className="absolute left-[5px] top-[6px] flex items-center gap-1 whitespace-nowrap border border-ink/15 bg-paper px-1 py-[2px] text-[7.5px] font-medium tabular-nums leading-none tracking-[0.04em]">
        <span className="h-[3px] w-[3px] rounded-full border border-ink/40" />
        {money(price)}
      </span>
    </span>
  );
}

/* ───────────────────────────── quick view ───────────────────────────── */

function QuickView({
  product,
  index,
  total,
  color,
  onColor,
  getSource,
  onClosed,
}: {
  product: Product;
  index: number;
  total: number;
  color: ColorOption;
  onColor: (c: ColorOption) => void;
  getSource: () => DOMRect | null;
  onClosed: (line?: Line) => void;
}) {
  const reduce = usePrefersReducedMotion();
  // `slot` is the garment's place, never moved; `figure` flies to it from the rail.
  const slot = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const rotate = useMotionValue(0);
  const veil = useMotionValue(0);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [state, setState] = useState<"idle" | "need-size" | "adding">("idle");
  const [leaving, setLeaving] = useState(false);
  const [settled, setSettled] = useState(false);
  const source = useRef(getSource);
  useLayoutEffect(() => {
    source.current = getSource;
  });

  const offsetFrom = useCallback((from: DOMRect | null) => {
    const to = slot.current?.getBoundingClientRect();
    if (!from || !to || !to.height || !from.height) return null;
    return { x: from.left - to.left, y: from.top - to.top, scale: from.height / to.height };
  }, []);

  // Lock the page behind the dialog without shifting it sideways.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const bar = window.innerWidth - html.clientWidth;
    const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
    html.style.overflow = "hidden";
    if (bar > 0) html.style.paddingRight = `${bar}px`;
    return () => {
      html.style.overflow = prev.overflow;
      html.style.paddingRight = prev.paddingRight;
    };
  }, []);

  // Off the hook and into the light: the piece flies from its place on the rail, then sways once.
  useLayoutEffect(() => {
    const start = offsetFrom(source.current());
    if (start) {
      x.set(start.x);
      y.set(start.y);
      scale.set(start.scale);
    }
    const t = { duration: reduce ? 0 : 1, ease: EASE };
    let live = true;
    void Promise.all([animate(x, 0, t), animate(y, 0, t), animate(scale, 1, t)]).then(() => {
      if (!live) return;
      setSettled(true);
      if (!reduce) push(rotate, -38);
    });
    animate(veil, 1, { duration: reduce ? 0 : 0.6, ease: "easeOut" });
    closeBtn.current?.focus({ preventScroll: true });
    return () => {
      live = false;
    };
  }, [offsetFrom, reduce, rotate, scale, veil, x, y]);

  const close = useCallback(
    async (line?: Line) => {
      if (leaving) return;
      setLeaving(true);
      setSettled(false);
      const end = offsetFrom(source.current());
      const t = { duration: reduce ? 0 : 0.9, ease: EASE, delay: reduce ? 0 : 0.15 };
      await Promise.all([
        animate(rotate, 0, { duration: reduce ? 0 : 0.3 }),
        end ? animate(x, end.x, t) : null,
        end ? animate(y, end.y, t) : null,
        end ? animate(scale, end.scale, t) : null,
        animate(veil, 0, { duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.3, ease: "easeInOut" }),
      ]);
      onClosed(line);
    },
    [leaving, offsetFrom, onClosed, reduce, rotate, scale, veil, x, y],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && state !== "adding") void close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, state]);

  const src = photoFor(product, color);

  function add() {
    if (!size) {
      setState("need-size");
      setTimeout(() => setState((s) => (s === "need-size" ? "idle" : s)), 1200);
      return;
    }
    setState("adding");
    const line: Line = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      color,
      size,
      silhouette: product.silhouette,
      pairSilhouette: product.pairSilhouette,
      image: src ?? undefined,
    };
    // A beat on the button, then the piece goes back on the rail and the bag opens.
    setTimeout(() => void close(line), reduce ? 0 : 550);
  }

  const busy = leaving || state === "adding";

  return (
    <div role="dialog" aria-modal="true" aria-label={product.name} className="fixed inset-0 z-[70]" data-lenis-prevent>
      {/* One pool of light across the whole room, centred on the garment */}
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(80%_45%_at_50%_32%,#ffffff_0%,#f8f8f6_60%,#f1f1ef_100%)] lg:bg-[radial-gradient(42%_62%_at_29%_52%,#ffffff_0%,#f8f8f6_58%,#f1f1ef_100%)]"
        style={{ opacity: veil }}
      />

      <div
        className={`relative flex h-full flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:overflow-hidden ${leaving ? "pointer-events-none" : ""}`}
      >
        {/* The garment, hanging in the light */}
        <section className="relative flex h-[62svh] shrink-0 items-center justify-center pt-24 lg:h-full lg:pt-16">
          <div ref={slot} className="relative aspect-[4/5] w-[min(72vw,calc((62svh-8rem)*0.8))] lg:w-[min(34vw,calc(70svh*0.8))]">
            {/* The cord from above and the hook, once the piece has arrived */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute bottom-[94%] left-1/2 flex -translate-x-1/2 flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: settled ? 1 : 0 }}
              transition={{ duration: settled ? 0.6 : 0.2 }}
            >
              <span className="h-[100svh] w-px bg-ink/25" />
              <Hook height={40} />
            </motion.div>
            <motion.div className="photo absolute inset-0" style={{ x, y, scale, originX: 0, originY: 0 }}>
              <motion.div className="absolute inset-0" style={{ rotate, originX: 0.5, originY: 0 }}>
                <AnimatePresence initial={false}>
                  <motion.div
                    key={color.name}
                    className="absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <ProductVisual
                      src={src}
                      alt={`${product.name} in ${color.name}`}
                      silhouette={product.silhouette}
                      hex={color.hex}
                      idPrefix={`quick-${product.slug}-${color.name}`}
                      sizes="(max-width: 1024px) 72vw, 34vw"
                      className="object-top"
                      preload
                    />
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* The piece */}
        <motion.aside
          className="relative flex border-t border-line lg:h-full lg:items-center lg:overflow-y-auto lg:overscroll-contain lg:border-t-0"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: leaving ? 0 : 1, x: leaving ? 12 : 0 }}
          transition={{ duration: leaving ? 0.35 : 0.8, delay: leaving ? 0 : 0.35, ease: EASE }}
        >
          <div className="w-full max-w-md px-5 pb-12 pt-6 md:px-12 lg:py-24 lg:pl-1.5 lg:pr-10">
            <p className="eyebrow tabular-nums text-muted">
              {pad(index + 1)} / {pad(total)}
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.4rem,4.2vw,3.8rem)] leading-[0.92] tracking-[-0.02em]">{product.name}</h2>
            <p className="mt-4 text-[15px]">
              <Price santim={product.priceCents} usdClassName="text-[13px]" />
            </p>

            {product.colors.length > 1 && (
              <div className="mt-8">
                <p className="eyebrow">
                  Colour <span className="ml-2 normal-case tracking-normal text-muted">{color.name}</span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => onColor(c)}
                      aria-label={c.name}
                      aria-pressed={c.name === color.name}
                      className={`grid h-9 w-9 place-items-center transition-shadow ${c.name === color.name ? "ring-1 ring-ink" : "ring-1 ring-line hover:ring-ink/40"}`}
                    >
                      <span className="h-5 w-5 rounded-full" style={{ background: c.hex }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <motion.div
              className="mt-8"
              animate={state === "need-size" ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.45 }}
            >
              <p className="eyebrow">
                Size{" "}
                <span className="ml-2 normal-case tracking-normal text-muted">
                  {state === "need-size" ? "Please choose a size" : size ?? "Select"}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    aria-pressed={size === s}
                    className={`grid h-11 min-w-11 place-items-center rounded-full border px-3 text-[12px] transition-colors duration-300 ${
                      size === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>

            <button type="button" onClick={add} disabled={busy} className="btn btn-solid mt-8 w-full">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={state === "adding" ? "adding" : "idle"}
                  className="inline-flex items-center gap-3"
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {state === "adding" ? (
                    <>
                      <motion.span
                        aria-hidden
                        className="block h-3.5 w-3.5 rounded-full border border-current border-t-transparent"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                      />
                      Adding
                    </>
                  ) : (
                    `Add to bag · ${dualMoney(product.priceCents, lineUsdCents(product.priceCents, 1))}`
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            <div className="mt-8 flex items-center justify-between gap-6 border-t border-line pt-5">
              <span className="eyebrow min-w-0 truncate text-muted">{product.materials}</span>
              <Link href={`/products/${product.slug}`} className="link shrink-0 text-[13px]">
                View product page →
              </Link>
            </div>
          </div>
        </motion.aside>
      </div>

      <motion.button
        ref={closeBtn}
        type="button"
        onClick={() => void close()}
        disabled={busy}
        className="group absolute right-5 top-5 z-10 flex items-center gap-3 md:right-10 md:top-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.5, delay: leaving ? 0 : 0.5 }}
      >
        <span className="eyebrow">Close</span>
        <span className="grid h-11 w-11 place-items-center border border-line text-lg leading-none transition-colors duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
          ×
        </span>
      </motion.button>
    </div>
  );
}
