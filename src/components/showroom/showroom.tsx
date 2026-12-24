"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type Transition,
} from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { COLLECTIONS, lookTotal, lookTotalUsd, tintFor, type Room, type ShowroomLook, type ShowroomPiece } from "@/data/looks";
import type { CategorySlug, ColorOption, Silhouette } from "@/lib/types";
import { Price } from "@/components/product/price";
import { cart } from "@/components/cart/cart-store";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";
import { holding, letGo } from "@/components/film/passage";

const EASE = [0.16, 1, 0.3, 1] as const;
/** Seconds each look takes to pass the front while the ring drifts on its own. */
const DWELL = 6.5;
/** After the reader turns the ring, it waits this long before drifting again. */
const REST_MS = 3200;

const rad = (d: number) => (d * Math.PI) / 180;
/** An angle folded into [-180, 180). */
/** Rounds to a fixed number of decimals; `+ 0` turns -0 into 0. */
const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places + 0;
const wrap = (d: number) =>((((d + 180) % 360) + 360) % 360) - 180;
const pad = (n: number) => String(n).padStart(2, "0");

/*
 * The showroom is a house of three rooms: Men, Women and Couples. In each, the
 * looks stand on a ring that turns slowly by itself; the look at the front is
 * the one in focus. Drag, swipe, use the arrows or the keyboard to turn it, and
 * open the look at the front to see it broken down piece by piece. Models are
 * only ever moved and scaled, never skewed, so the photography is not distorted.
 */

/* ───────────────────────────── section ───────────────────────────── */

export function Showroom({
  looks,
  initial = "men",
  rooms = COLLECTIONS,
}: {
  looks: ShowroomLook[];
  initial?: CategorySlug;
  /** The collections, in order, from the CMS. */
  rooms?: Room[];
}) {
  const [category, setCategory] = useState<CategorySlug>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [wipe, setWipe] = useState(0);
  const slots = useRef<Record<string, HTMLDivElement | null>>({});
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});

  // Arriving through the film's door: let the film's last frame go once this room's figures are
  // decoded and painted, so the dissolve opens on a finished room, not on pictures still coming in
  // (decoding them is heavy, and would stall the first frames of the fade). Never wait long.
  useEffect(() => {
    if (!holding()) {
      letGo();
      return;
    }
    let raf = 0;
    let cap = 0;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      clearTimeout(cap);
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => letGo());
      });
    };
    cap = window.setTimeout(go, 900);
    const figures = document.querySelectorAll<HTMLImageElement>("#showroom img[data-figure]");
    Promise.allSettled([...figures].map((img) => img.decode())).then(go);
    return () => {
      done = true;
      clearTimeout(cap);
      cancelAnimationFrame(raf);
    };
  }, []);

  const room = useMemo(() => looks.filter((l) => l.category === category), [looks, category]);
  const collection = rooms.find((c) => c.slug === category) ?? rooms[0] ?? COLLECTIONS[0];
  const selected = looks.find((l) => l.id === open) ?? null;

  const choose = (next: CategorySlug) => {
    if (next === category) return;
    setCategory(next);
    setWipe((w) => w + 1);
    window.history.replaceState(null, "", next === rooms[0]?.slug ? "/showroom" : `/showroom?collection=${next}`);
  };

  return (
    <section
      id="showroom"
      aria-label="The showroom"
      className="relative h-svh min-h-[640px] overflow-hidden bg-paper"
    >
      {/* The hall: a pool of light on a pale floor, the room's name set huge behind. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 46%, #ffffff 0%, #f7f7f5 45%, #ececea 100%), linear-gradient(#fff, #f2f2f0)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[30svh] h-px bg-ink/[0.06] md:bottom-[19svh]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={collection.slug}
            className="select-none whitespace-nowrap font-serif text-[30vw] italic leading-none text-ink/[0.045] md:text-[22vw]"
            initial={{ opacity: 0, y: "6%", letterSpacing: "0.08em" }}
            animate={{ opacity: 1, y: "0%", letterSpacing: "0em" }}
            exit={{ opacity: 0, y: "-6%" }}
            transition={{ duration: 1.4, ease: EASE }}
          >
            {collection.name}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Top line: the house, the rooms */}
      <div className="absolute inset-x-0 top-0 z-30 mx-auto flex max-w-[1680px] flex-col items-center gap-5 px-5 pt-24 md:flex-row md:items-start md:justify-between md:px-10 md:pt-28">
        <div className="hidden md:block md:w-64" />
        <Rooms rooms={rooms} looks={looks} active={category} onChoose={choose} />
        <div className="hidden md:block md:w-64" />
      </div>

      {/* The ring of the room in view */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={category}
          // isolate: the ring's depth order stays inside it, under the look detail.
          className="absolute inset-0 isolate"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.5, delay: 0.15 } }}
          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.45, ease: EASE } }}
        >
          <Carousel
            looks={room}
            line={collection.line}
            paused={open !== null}
            hidden={open}
            setSlot={(id, el) => {
              slots.current[id] = el;
            }}
            setButton={(id, el) => {
              buttons.current[id] = el;
            }}
            onOpen={setOpen}
          />
        </motion.div>
      </AnimatePresence>

      {/* A black wipe between rooms */}
      <AnimatePresence>
        {wipe > 0 && (
          <motion.div
            key={wipe}
            aria-hidden
            className="pointer-events-none absolute inset-0 z-20 bg-ink"
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)", "inset(0 0% 0 100%)"] }}
            transition={{ duration: 1.1, times: [0, 0.45, 1], ease: [0.76, 0, 0.24, 1] }}
          />
        )}
      </AnimatePresence>

      {selected && (
        <LookDetail
          key={selected.id}
          look={selected}
          getSource={() => slots.current[selected.id]?.getBoundingClientRect() ?? null}
          onClosed={() => {
            const id = selected.id;
            setOpen(null);
            requestAnimationFrame(() => buttons.current[id]?.focus({ preventScroll: true }));
          }}
        />
      )}
    </section>
  );
}

function Rooms({
  rooms,
  looks,
  active,
  onChoose,
}: {
  rooms: Room[];
  looks: ShowroomLook[];
  active: CategorySlug;
  onChoose: (c: CategorySlug) => void;
}) {
  return (
    <motion.nav
      aria-label="Collections"
      className="flex items-center gap-6 sm:gap-10"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.4, ease: EASE }}
    >
      {rooms.map((c) => {
        const on = c.slug === active;
        const count = looks.filter((l) => l.category === c.slug).length;
        return (
          <button
            key={c.slug}
            type="button"
            onClick={() => onChoose(c.slug)}
            aria-pressed={on}
            className={`group relative pb-2 transition-colors duration-500 ${on ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            <span className="eyebrow">{c.name}</span>
            <sup className="ml-1.5 text-[9px] tabular-nums tracking-[0.1em]">{pad(count)}</sup>
            {on && (
              <motion.span
                layoutId="room-underline"
                className="absolute inset-x-0 -bottom-px h-px bg-ink"
                transition={{ duration: 0.7, ease: EASE }}
              />
            )}
          </button>
        );
      })}
    </motion.nav>
  );
}

function Arrow({ dir, disabled, onClick, label }: { dir: "prev" | "next"; disabled?: boolean; onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label ?? (dir === "prev" ? "Previous" : "Next")}
      className="grid h-11 w-11 place-items-center border border-line bg-paper/70 backdrop-blur transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30"
    >
      <span aria-hidden>{dir === "prev" ? "←" : "→"}</span>
    </button>
  );
}

/* ───────────────────────────── the ring ───────────────────────────── */

function Carousel({
  looks,
  line,
  paused,
  hidden,
  setSlot,
  setButton,
  onOpen,
}: {
  looks: ShowroomLook[];
  line: string;
  paused: boolean;
  hidden: string | null;
  setSlot: (id: string, el: HTMLDivElement | null) => void;
  setButton: (id: string, el: HTMLButtonElement | null) => void;
  onOpen: (id: string) => void;
}) {
  const reduce = usePrefersReducedMotion();
  const n = looks.length;
  const step = 360 / n;
  // The ring arrives with a turn, unless motion is reduced.
  const theta = useMotionValue(reduce ? 0 : -step * 1.6);
  const radius = useMotionValue(420);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);

  const control = useRef<AnimationPlaybackControls | null>(null);
  const restUntil = useRef(0);
  // Frame time, so pauses are measured on the same clock as the drift.
  const clock = useRef(0);
  const hovering = useRef(false);
  const moved = useRef(false);
  const drag = useRef<{ x: number; last: number; time: number; from: number; v: number } | null>(null);
  const wheelSnap = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const size = () => {
      const w = window.innerWidth;
      radius.set(w < 640 ? w * 0.42 : w < 1024 ? w * 0.36 : Math.min(w * 0.3, 560));
    };
    size();
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, [radius]);

  const run = useCallback(
    (to: number, options: Transition) => {
      control.current?.stop();
      const c = animate(theta, to, options);
      control.current = c;
      void c.then(() => {
        if (control.current === c) control.current = null;
      });
    },
    [theta],
  );

  useEffect(() => {
    if (!reduce) run(0, { duration: 1.9, ease: EASE });
    return () => control.current?.stop();
  }, [reduce, run]);

  const rest = () => {
    restUntil.current = clock.current + REST_MS;
    setTouched(true);
  };

  // The slow, continuous turn.
  useAnimationFrame((time, delta) => {
    clock.current = time;
    if (reduce || paused || drag.current || control.current || hovering.current) return;
    if (time < restUntil.current) return;
    theta.set(theta.get() + ((step / DWELL) * Math.min(delta, 50)) / 1000);
  });

  useMotionValueEvent(theta, "change", (t) => {
    const i = ((Math.round(t / step) % n) + n) % n;
    setActive((a) => (a === i ? a : i));
  });

  /** Turns the ring the short way round until look `i` is at the front. */
  const goTo = (i: number) => {
    const t = theta.get();
    const base = i * step;
    rest();
    run(base + Math.round((t - base) / 360) * 360, { duration: reduce ? 0 : 1.2, ease: EASE });
  };
  const turn = (d: 1 | -1) => {
    rest();
    run((Math.round(theta.get() / step) + d) * step, { duration: reduce ? 0 : 1.1, ease: EASE });
  };

  const look = looks[active];

  return (
    <>
      {/* The stage: drag or swipe to turn */}
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={`Looks, ${look.number} of ${n} in view`}
        tabIndex={0}
        className="absolute inset-x-0 bottom-[30svh] top-[24svh] cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing md:bottom-[18svh] md:top-[19svh]"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") turn(1);
          else if (e.key === "ArrowLeft") turn(-1);
          else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(look.id);
          } else return;
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          control.current?.stop();
          control.current = null;
          moved.current = false;
          drag.current = { x: e.clientX, last: e.clientX, time: e.timeStamp, from: theta.get(), v: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (!moved.current) {
            if (Math.abs(dx) < 6) return;
            moved.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          const k = step / Math.max(180, radius.get() * 0.75);
          theta.set(d.from - dx * k);
          const dt = Math.max(8, e.timeStamp - d.time);
          d.v = 0.7 * (((d.last - e.clientX) * k) / dt) * 1000 + 0.3 * d.v;
          d.last = e.clientX;
          d.time = e.timeStamp;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d || !moved.current) return;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          rest();
          // Throw the ring, then let it come to rest on the nearest look.
          const v = Math.max(-720, Math.min(720, d.v));
          const to = Math.round((theta.get() + v * 0.28) / step) * step;
          run(to, reduce ? { duration: 0 } : { type: "spring", velocity: v, stiffness: 70, damping: 18, restDelta: 0.01 });
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onWheel={(e) => {
          // Sideways scrolling (trackpads) turns the ring; vertical scrolling is left to the page.
          if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
          control.current?.stop();
          control.current = null;
          theta.set(theta.get() + e.deltaX * 0.12);
          rest();
          if (wheelSnap.current) clearTimeout(wheelSnap.current);
          wheelSnap.current = setTimeout(() => {
            run(Math.round(theta.get() / step) * step, { duration: 0.8, ease: EASE });
          }, 160);
        }}
      >
        {looks.map((l, i) => (
          <RingLook
            key={l.id}
            look={l}
            index={i}
            step={step}
            theta={theta}
            radius={radius}
            isActive={active === i}
            hidden={hidden === l.id}
            slotRef={(el) => setSlot(l.id, el)}
            buttonRef={(el) => setButton(l.id, el)}
            onHover={(h) => {
              hovering.current = h;
            }}
            onSelect={() => {
              if (moved.current) return;
              if (active === i) onOpen(l.id);
              else goTo(i);
            }}
          />
        ))}
      </div>

      {/* Counter and arrows */}
      <div className="absolute right-5 top-24 z-30 hidden items-center gap-5 md:right-10 md:top-28 md:flex">
        <p className="eyebrow tabular-nums">
          {pad(active + 1)} <span className="text-muted">/ {pad(n)}</span>
        </p>
        <div className="flex gap-1">
          <Arrow dir="prev" label="Previous look" onClick={() => turn(-1)} />
          <Arrow dir="next" label="Next look" onClick={() => turn(1)} />
        </div>
      </div>

      {/* Index of the room: one mark per look */}
      <div className="absolute inset-x-0 bottom-[25svh] z-20 flex justify-center md:bottom-[14svh]">
        <div className="flex items-center gap-1.5">
          {looks.map((l, i) => (
            <button
              key={l.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Look ${l.number}, ${l.name}`}
              aria-current={i === active}
              className="group grid h-6 place-items-center px-0.5"
            >
              <span
                className={`block h-px transition-all duration-700 ease-out-expo ${
                  i === active ? "w-8 bg-ink" : "w-3 bg-ink/25 group-hover:bg-ink/60"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {!reduce && (
        <motion.p
          aria-hidden
          className="eyebrow pointer-events-none absolute inset-x-0 bottom-[21svh] z-20 text-center text-muted md:bottom-[10.5svh]"
          animate={{ opacity: touched ? 0 : 1 }}
          transition={{ duration: 0.8 }}
        >
          Drag to turn · Select to open
        </motion.p>
      )}

      {/* Caption of the look in front */}
      <div className="absolute inset-x-0 bottom-0 z-20 mx-auto flex max-w-[1680px] items-end justify-between gap-6 px-5 pb-6 md:px-10 md:pb-9">
        <div className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={look.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.55, ease: EASE }}
            >
              <p className="eyebrow text-muted">
                Look {look.number} · {look.tone}
              </p>
              <h1 className="mt-2 font-serif text-[clamp(2.4rem,5.4vw,5.4rem)] leading-[0.9] tracking-[-0.02em]">
                {look.name}
              </h1>
            </motion.div>
          </AnimatePresence>
          <p className="eyebrow mt-3 hidden text-muted md:block">{line}</p>
        </div>
        <div className="hidden shrink-0 text-right md:block">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={look.id}
              className="mb-4 ml-auto max-w-xs text-[13px] leading-relaxed text-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            >
              {look.mood}
            </motion.p>
          </AnimatePresence>
          <button type="button" className="btn btn-solid" onClick={() => onOpen(look.id)}>
            View the look · {look.pieces.length} pieces
          </button>
        </div>
      </div>

      {/* Mobile controls */}
      <div className="absolute inset-x-5 bottom-[13svh] z-20 flex items-center justify-between md:hidden">
        <Arrow dir="prev" label="Previous look" onClick={() => turn(-1)} />
        <button type="button" className="btn btn-solid px-6 py-3.5" onClick={() => onOpen(look.id)}>
          View the look
        </button>
        <Arrow dir="next" label="Next look" onClick={() => turn(1)} />
      </div>
    </>
  );
}

function RingLook({
  look,
  index,
  step,
  theta,
  radius,
  isActive,
  hidden,
  slotRef,
  buttonRef,
  onHover,
  onSelect,
}: {
  look: ShowroomLook;
  index: number;
  step: number;
  theta: MotionValue<number>;
  radius: MotionValue<number>;
  isActive: boolean;
  hidden: boolean;
  slotRef: (el: HTMLDivElement | null) => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onHover: (hovering: boolean) => void;
  onSelect: () => void;
}) {
  // Position on the ring: 0° is the front, centre stage.
  const rel = useTransform(theta, (t) => wrap(index * step - t));
  const depth = useTransform(rel, (r) => (Math.cos(rad(r)) + 1) / 2);
  // Values are rounded so the server-rendered styles match the browser's exactly
  // (the server writes fewer decimals, which otherwise breaks hydration).
  const x = useTransform([rel, radius], ([r, R]: number[]) => round(Math.sin(rad(r)) * R, 2));
  const scale = useTransform(depth, (d) => round(0.4 + 0.6 * Math.pow(d, 1.6), 4));
  const opacity = useTransform(depth, (d) => round(0.06 + 0.94 * Math.pow(d, 2.4), 4));
  const y = useTransform(depth, (d) => `${round((1 - d) * -9, 3)}%`);
  const zIndex = useTransform(depth, (d) => Math.round(d * 100));
  const shadow = useTransform(depth, (d) => round(d * d, 4));

  return (
    <motion.div
      className="photo pointer-events-none absolute inset-0 flex items-end justify-center will-change-transform"
      style={{ x, y, scale, opacity, zIndex, transformOrigin: "50% 100%" }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={onSelect}
        onPointerEnter={() => isActive && onHover(true)}
        onPointerLeave={() => onHover(false)}
        data-cursor={isActive ? "View look" : "Bring forward"}
        aria-label={isActive ? `Open look ${look.number}, ${look.name}` : `Bring forward look ${look.number}, ${look.name}`}
        tabIndex={-1}
        className="group pointer-events-auto relative h-full outline-none"
        style={{ aspectRatio: `${look.width} / ${look.height}` }}
        draggable={false}
      >
        <motion.span
          aria-hidden
          className="absolute -bottom-1 left-1/2 h-5 w-[64%] -translate-x-1/2 rounded-[50%] bg-ink/25 blur-xl transition-transform duration-700 ease-out-expo group-hover:scale-x-110"
          style={{ opacity: shadow }}
        />
        <div
          ref={slotRef}
          className="relative h-full w-full transition-transform duration-[900ms] ease-out-expo group-hover:-translate-y-2"
          style={{ visibility: hidden ? "hidden" : "visible" }}
        >
          <Image
            src={look.model}
            alt={`Model wearing look ${look.number}, ${look.name}: ${look.pieces.map((p) => p.name).join(", ")}`}
            fill
            sizes="(max-width: 640px) 60vw, (max-width: 1024px) 36vw, 24vw"
            quality={90}
            loading="eager"
            fetchPriority={index === 0 ? "high" : "auto"}
            className="photo object-contain"
            draggable={false}
            data-figure
          />
        </div>
      </button>
    </motion.div>
  );
}

/* ─────────────────────────── look detail ─────────────────────────── */

/** Roughly how tall a piece stands on the model, as a share of the photograph. */
const SPAN: Partial<Record<Silhouette, number>> = {
  coat: 0.5, jacket: 0.32, knit: 0.3, shirt: 0.3, pants: 0.46, skirt: 0.32, dress: 0.5,
  shoes: 0.08, bag: 0.16, watch: 0.05, tie: 0.18, jewellery: 0.05,
};

type Ghost = { id: string; src: string; box: DOMRect; dx: number; dy: number; s: number };

function LookDetail({
  look,
  getSource,
  onClosed,
}: {
  look: ShowroomLook;
  getSource: () => DOMRect | null;
  onClosed: () => void;
}) {
  const reduce = usePrefersReducedMotion();
  const figure = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const tiles = useRef<Record<string, HTMLSpanElement | null>>({});
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const veil = useMotionValue(0);
  const [leaving, setLeaving] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  // Pieces separate from the model into their places once it has landed.
  const [ghosts, setGhosts] = useState<Ghost[] | null>(null);
  const [placed, setPlaced] = useState<Set<string> | "all">(reduce ? "all" : new Set());
  // Colours chosen in the inspector, by piece id. The model keeps standing in
  // the same photograph; each recoloured piece is painted over it.
  const [chosen, setChosen] = useState<Record<string, ColorOption>>({});
  const show = useCallback((i: number | null) => setActive(i), []);
  const tints = look.pieces.flatMap((p) => {
    const c = chosen[p.id];
    const src = c ? tintFor(look.id, p.file, c.name) : null;
    return src ? [{ id: p.id, src }] : [];
  });
  const source = useRef(getSource);
  useLayoutEffect(() => {
    source.current = getSource;
  });

  const offsetFrom = useCallback((from: DOMRect | null) => {
    const to = figure.current?.getBoundingClientRect();
    if (!from || !to || !to.height) return null;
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

  /** Where each piece starts on the model, and the tile it flies to. */
  const breakaway = useCallback((): Ghost[] => {
    const f = figure.current?.getBoundingClientRect();
    if (!f?.height) return [];
    return look.pieces.flatMap((p) => {
      const tile = tiles.current[p.id];
      const box = tile?.getBoundingClientRect();
      if (!box?.height || box.bottom < 0 || box.top > window.innerHeight * 1.5) return [];
      const [ax, ay] = p.anchor;
      const span = SPAN[p.product?.silhouette ?? "shirt"] ?? 0.3;
      return [
        {
          id: p.id,
          src: p.image,
          box,
          dx: f.left + ax * f.width - (box.left + box.width / 2),
          dy: f.top + ay * f.height - (box.top + box.height / 2),
          s: Math.max(0.08, Math.min(1, (f.height * span) / box.height)),
        },
      ];
    });
  }, [look.pieces]);

  // The model leaves its place on the ring and settles on the left; then the
  // pieces lift off it into their places.
  useLayoutEffect(() => {
    const start = offsetFrom(source.current());
    if (start) {
      x.set(start.x);
      y.set(start.y);
      scale.set(start.scale);
    }
    const t = { duration: reduce ? 0 : 1.1, ease: EASE };
    let live = true;
    void Promise.all([animate(x, 0, t), animate(y, 0, t), animate(scale, 1, t)]).then(() => {
      if (!live || reduce) return;
      const g = breakaway();
      setGhosts(g);
      const flying = new Set(g.map((v) => v.id));
      // Pieces without a visible tile simply appear.
      setPlaced(new Set(look.pieces.filter((p) => !flying.has(p.id)).map((p) => p.id)));
    });
    animate(veil, 1, { duration: 0.6, ease: "easeOut" });
    closeBtn.current?.focus({ preventScroll: true });
    return () => {
      live = false;
    };
  }, [breakaway, look.pieces, offsetFrom, reduce, scale, veil, x, y]);

  const land = (id: string) => {
    if (placed === "all") return;
    const next = new Set(placed).add(id);
    if (next.size < look.pieces.length) {
      setPlaced(next);
      return;
    }
    setPlaced("all");
    setGhosts(null);
  };

  const close = useCallback(async () => {
    if (leaving) return;
    setLeaving(true);
    show(null);
    setGhosts(null);
    // Back on the ring the look is shown as styled.
    setChosen({});
    const end = offsetFrom(source.current());
    const t = { duration: 0.95, ease: EASE, delay: 0.2 };
    await Promise.all([
      end ? animate(x, end.x, t) : null,
      end ? animate(y, end.y, t) : null,
      end ? animate(scale, end.scale, t) : null,
      animate(veil, 0, { duration: 0.8, delay: 0.35, ease: "easeInOut" }),
    ]);
    onClosed();
  }, [leaving, offsetFrom, onClosed, scale, show, veil, x, y]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (active !== null) show(null);
      else void close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close, show]);

  // A slight drift of the model with the pointer, for depth.
  const px = useSpring(0, { stiffness: 60, damping: 20 });
  const piece = active === null ? null : look.pieces[active];
  const focus = look.pieces[hover ?? active ?? -1] ?? null;
  const isPlaced = (id: string) => placed === "all" || placed.has(id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Look ${look.number}, ${look.name}`}
      className="fixed inset-0 z-[70]"
      data-lenis-prevent
    >
      <motion.div className="absolute inset-0 bg-paper" style={{ opacity: veil }} />

      <div
        className={`relative flex h-full flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:overflow-hidden ${leaving ? "pointer-events-none" : ""}`}
      >
        {/* Model */}
        <section
          className="relative flex h-[64svh] shrink-0 items-end justify-center pb-6 pt-20 lg:h-full lg:pb-10 lg:pt-0"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            px.set(((e.clientX - r.left) / r.width - 0.5) * -14);
          }}
          onPointerLeave={() => px.set(0)}
        >
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: veil,
              background: "radial-gradient(70% 55% at 50% 55%, #ffffff 0%, #f6f6f4 60%, #eeeeec 100%)",
            }}
          />
          <motion.button
            ref={closeBtn}
            type="button"
            onClick={() => void close()}
            className="group absolute left-5 top-5 z-10 flex items-center gap-3 md:left-10 md:top-8"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: leaving ? 0 : 1, x: 0 }}
            transition={{ duration: 0.6, delay: leaving ? 0 : 0.6 }}
          >
            <span className="grid h-11 w-11 place-items-center border border-line transition-colors duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
              ←
            </span>
            <span className="eyebrow">Back to showroom</span>
          </motion.button>

          <motion.div className="photo" style={{ x: px }}>
            <motion.div
              ref={figure}
              className="relative h-[calc(64svh-7.5rem)] max-w-[calc(100vw-2.5rem)] lg:h-[84svh] lg:max-w-[38vw]"
              style={{ aspectRatio: `${look.width} / ${look.height}`, x, y, scale, originX: 0, originY: 0 }}
            >
              <Image
                src={look.model}
                alt={`Model wearing look ${look.number}`}
                fill
                sizes="(max-width: 1024px) 70vw, 40vw"
                quality={90}
                className="photo object-contain"
                draggable={false}
              />
              {/* Recoloured pieces, laid exactly over the photograph */}
              <AnimatePresence initial={false}>
                {tints.map((t) => (
                  <motion.div
                    key={t.src}
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: EASE }}
                  >
                    <Image src={t.src} alt="" fill unoptimized className="object-contain" draggable={false} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {/* Where the piece in focus sits on the model */}
              <AnimatePresence>
                {focus && !leaving && (
                  <motion.span
                    key={focus.id}
                    aria-hidden
                    className="pointer-events-none absolute grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center"
                    style={{ left: `${focus.anchor[0] * 100}%`, top: `${focus.anchor[1] * 100}%` }}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.5, ease: EASE }}
                  >
                    <motion.span
                      className="absolute inset-0 rounded-full border border-ink"
                      animate={reduce ? undefined : { scale: [0.7, 1.25], opacity: [0.9, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                    />
                    <span className="h-2 w-2 rounded-full bg-ink" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>

          <motion.p
            className="eyebrow absolute bottom-6 left-5 hidden text-muted md:left-10 lg:block"
            initial={{ opacity: 0 }}
            animate={{ opacity: leaving ? 0 : 1 }}
            transition={{ duration: 0.6, delay: leaving ? 0 : 0.9 }}
          >
            Look {look.number} · {look.tone}
          </motion.p>
        </section>

        {/* Pieces */}
        <motion.aside
          className="relative border-t border-line bg-paper lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:border-t-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: leaving ? 0 : 1 }}
          transition={{ duration: leaving ? 0.4 : 0.8, delay: leaving ? 0 : 0.35 }}
        >
          <div className="mx-auto max-w-3xl px-5 py-10 md:px-12 md:py-16 lg:px-16 lg:py-20">
            <AnimatePresence mode="wait" initial={false}>
              {piece ? (
                <PieceInspector
                  key={piece.id}
                  look={look}
                  index={active!}
                  onIndex={show}
                  onBack={() => show(null)}
                  color={chosen[piece.id] ?? piece.color}
                  onColor={(c) => setChosen((m) => ({ ...m, [piece.id]: c }))}
                />
              ) : (
                <PieceGrid
                  key="grid"
                  look={look}
                  chosen={chosen}
                  onColor={(id, c) => setChosen((m) => ({ ...m, [id]: c }))}
                  leaving={leaving}
                  setTile={(id, el) => {
                    tiles.current[id] = el;
                  }}
                  isPlaced={isPlaced}
                  onHover={setHover}
                  onPick={(i) => {
                    setHover(null);
                    // Opening a piece mid-flight lands the rest at once.
                    setGhosts(null);
                    setPlaced("all");
                    show(i);
                  }}
                />
              )}
            </AnimatePresence>
          </div>
        </motion.aside>
      </div>

      {/* The pieces in flight, from the model to their places */}
      {ghosts && !leaving && (
        // The layer itself multiplies onto the page, so the white of each photograph drops away in flight.
        <div aria-hidden className="pointer-events-none fixed inset-0 z-10 mix-blend-multiply">
          {ghosts.map((g, i) => (
            <motion.div
              key={g.id}
              className="absolute"
              style={{ left: g.box.left, top: g.box.top, width: g.box.width, height: g.box.height }}
              initial={{ x: g.dx, y: g.dy, scale: g.s, opacity: 0 }}
              animate={{
                x: [g.dx, g.dx, 0],
                y: [g.dy, g.dy - 14, 0],
                scale: [g.s, g.s * 1.08, 1],
                opacity: [0, 1, 1],
              }}
              transition={{ duration: 1.45, delay: 0.05 + i * 0.13, times: [0, 0.24, 1], ease: EASE }}
              onAnimationComplete={() => land(g.id)}
            >
              <Image src={g.src} alt="" fill sizes="(max-width: 1024px) 45vw, 26vw" className="photo object-contain" />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function PieceGrid({
  look,
  chosen,
  onColor,
  leaving,
  setTile,
  isPlaced,
  onHover,
  onPick,
}: {
  look: ShowroomLook;
  chosen: Record<string, ColorOption>;
  /** Puts a piece in another colour, on its tile and on the model. */
  onColor: (id: string, c: ColorOption) => void;
  leaving: boolean;
  setTile: (id: string, el: HTMLSpanElement | null) => void;
  isPlaced: (id: string) => boolean;
  onHover: (i: number | null) => void;
  onPick: (i: number) => void;
}) {
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease: EASE },
  });
  return (
    <motion.div exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.45, ease: EASE }}>
      <motion.p className="eyebrow text-muted" {...rise(0.45)}>
        Look {look.number} · {look.tone}
      </motion.p>
      <motion.h2 className="mt-4 font-serif text-[clamp(3rem,5.5vw,5.5rem)] leading-[0.9] tracking-[-0.02em]" {...rise(0.52)}>
        {look.name}
      </motion.h2>
      <motion.p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted" {...rise(0.6)}>
        {look.mood}
      </motion.p>
      <motion.div className="mt-10 flex items-baseline justify-between border-b border-ink pb-3" {...rise(0.66)}>
        <span className="eyebrow">{look.pieces.length} pieces</span>
        <Price santim={lookTotal(look)} usdAmount={lookTotalUsd(look)} className="font-serif text-2xl" usdClassName="font-sans text-[13px] tracking-normal" />
      </motion.div>

      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6" onPointerLeave={() => onHover(null)}>
        {look.pieces.map((piece, i) => {
          const placed = isPlaced(piece.id);
          return (
            <motion.li
              key={piece.id}
              className={i === 0 ? "col-span-2" : ""}
              // Tiles hold still so the pieces can land in them; only their captions fade up.
              initial={{ opacity: 0 }}
              animate={{ opacity: leaving ? 0 : 1 }}
              transition={{ duration: leaving ? 0.3 : 0.8, delay: leaving ? 0 : 0.6 + i * 0.06, ease: EASE }}
            >
              <button
                type="button"
                onClick={() => onPick(i)}
                onPointerEnter={() => onHover(i)}
                onFocus={() => onHover(i)}
                onBlur={() => onHover(null)}
                data-cursor="Inspect"
                className="group block w-full text-left"
              >
                <span
                  className={`relative block overflow-hidden bg-mist ${i === 0 ? "aspect-[16/11]" : "aspect-[4/5]"}`}
                >
                  <span className="photo absolute inset-0 block">
                    <span
                      ref={(el) => setTile(piece.id, el)}
                      className="absolute inset-[10%] block transition-[transform,opacity] duration-[1.2s] ease-out-expo group-hover:scale-[1.06]"
                      style={{ opacity: placed ? 1 : 0, transitionDuration: placed ? "0.2s, 0.2s" : undefined }}
                    >
                      <Image
                        src={chosen[piece.id]?.image ?? piece.image}
                        alt={piece.name}
                        fill
                        sizes="(max-width: 1024px) 45vw, 26vw"
                        className="photo object-contain"
                      />
                    </span>
                  </span>
                  <span className="eyebrow absolute left-4 top-4 text-muted">{pad(i + 1)}</span>
                  <span className="eyebrow absolute bottom-4 right-4 translate-y-2 opacity-0 transition-all duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100">
                    Inspect →
                  </span>
                </span>
                <span className="mt-4 flex items-start justify-between gap-3">
                  <span>
                    <span className="eyebrow block text-muted">{piece.kind}</span>
                    <span className="link mt-1.5 block text-[15px]">{piece.name}</span>
                  </span>
                  <Price stacked santim={piece.priceCents} className="text-[14px]" />
                </span>
              </button>
              <Swatches piece={piece} color={chosen[piece.id]} onColor={(c) => onColor(piece.id, c)} />
            </motion.li>
          );
        })}
      </ul>
    </motion.div>
  );
}

/** The colours a piece comes in; picking one repaints it on the model. */
function Swatches({
  piece,
  color,
  onColor,
}: {
  piece: ShowroomPiece;
  color: ColorOption | undefined;
  onColor: (c: ColorOption) => void;
}) {
  const colors = piece.product?.colors ?? [];
  if (colors.length < 2) return null;
  const current = color?.name ?? piece.colorName;
  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="flex gap-1.5" role="group" aria-label={`${piece.name} colours`}>
        {colors.map((c) => {
          const on = c.name === current;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => onColor(c)}
              aria-label={c.name}
              aria-pressed={on}
              title={c.name}
              className={`grid h-6 w-6 place-items-center rounded-full transition-shadow duration-300 ${
                on ? "ring-1 ring-ink ring-offset-2 ring-offset-paper" : "hover:ring-1 hover:ring-line hover:ring-offset-2 hover:ring-offset-paper"
              }`}
            >
              <span className="h-[18px] w-[18px] rounded-full border border-ink/15" style={{ background: c.hex }} />
            </button>
          );
        })}
      </div>
      <span className="eyebrow truncate text-muted">{current}</span>
    </div>
  );
}

function PieceInspector({
  look,
  index,
  onIndex,
  onBack,
  color,
  onColor,
}: {
  look: ShowroomLook;
  index: number;
  onIndex: (i: number) => void;
  onBack: () => void;
  /** The colour shown, kept by the look so the model wears it too. */
  color: ColorOption | null;
  onColor: (c: ColorOption) => void;
}) {
  const piece: ShowroomPiece = look.pieces[index];
  const product = piece.product;
  const [size, setSize] = useState<string | null>(product?.sizes.length === 1 ? product.sizes[0] : null);
  const [state, setState] = useState<"idle" | "added" | "need-size">("idle");
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const figure = useRef<HTMLDivElement>(null);
  const image = color?.image ?? piece.image;
  const worn = color?.name === piece.colorName;

  function add() {
    if (!product || !color) return;
    if (!size) {
      setState("need-size");
      setTimeout(() => setState("idle"), 1200);
      return;
    }
    cart.add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        color,
        size,
        silhouette: product.silhouette,
        pairSilhouette: product.pairSilhouette,
        image,
      },
      1,
      figure.current,
    );
    setState("added");
    setTimeout(() => setState("idle"), 1800);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="eyebrow link text-muted hover:text-ink">
          ← All pieces
        </button>
        <div className="flex items-center gap-4">
          <span className="eyebrow tabular-nums">
            0{index + 1} <span className="text-muted">/ 0{look.pieces.length}</span>
          </span>
          <div className="flex gap-1">
            <Arrow dir="prev" disabled={index === 0} onClick={() => onIndex(index - 1)} />
            <Arrow dir="next" disabled={index === look.pieces.length - 1} onClick={() => onIndex(index + 1)} />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-10">
        {/* Close inspection: hover (or tap) to magnify where you point. */}
        <div
          ref={figure}
          className="relative aspect-[4/5] cursor-zoom-in overflow-hidden bg-mist"
          data-cursor={zoom ? undefined : "Zoom"}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onPointerLeave={() => setZoom(null)}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom((z) => (z ? null : { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }));
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={image}
              className="photo absolute inset-[8%]"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
            >
              <div
                className="relative h-full w-full transition-transform duration-500 ease-out-expo"
                style={{
                  transform: zoom ? "scale(2)" : "scale(1)",
                  transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : "50% 50%",
                }}
              >
                <Image src={image} alt={piece.name} fill sizes="(max-width: 768px) 90vw, 40vw" quality={90} loading="eager" className="photo object-contain" />
              </div>
            </motion.div>
          </AnimatePresence>
          {worn && <span className="eyebrow absolute left-4 top-4 bg-paper px-2.5 py-1.5">As styled</span>}
        </div>

        <div>
          <p className="eyebrow text-muted">{piece.kind}</p>
          <h3 className="mt-3 font-serif text-4xl leading-[0.95] tracking-[-0.01em] md:text-5xl">{piece.name}</h3>
          <p className="mt-4 text-lg">
            <Price santim={piece.priceCents} usdClassName="text-[14px]" />
          </p>
          {product && <p className="mt-5 text-[14px] leading-relaxed text-muted">{product.description}</p>}

          {product && product.colors.length > 1 && (
            <div className="mt-8">
              <p className="eyebrow">
                Colour <span className="ml-2 normal-case tracking-normal text-muted">{color?.name}</span>
              </p>
              <div className="mt-3 flex gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onColor(c)}
                    aria-label={c.name}
                    aria-pressed={c.name === color?.name}
                    className={`relative h-16 w-14 overflow-hidden bg-mist transition-[box-shadow] duration-300 ${
                      c.name === color?.name ? "ring-1 ring-ink" : "hover:ring-1 hover:ring-line"
                    }`}
                  >
                    {c.image ? (
                      <Image src={c.image} alt="" fill sizes="56px" className="photo object-contain p-1.5" />
                    ) : (
                      <span className="absolute inset-3 rounded-full" style={{ background: c.hex }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product && (
            <motion.div
              className="mt-7"
              animate={state === "need-size" ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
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
                    className={`min-w-12 border px-3 py-2.5 text-[12px] transition-colors duration-300 ${
                      size === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {product ? (
            <button type="button" onClick={add} className="btn btn-solid mt-8 w-full">
              {state === "added" ? "Added to bag" : "Add to bag"}
            </button>
          ) : (
            <p className="eyebrow mt-8 border border-line py-4 text-center text-muted">Available in the boutique</p>
          )}

          {product && (
            <>
              <dl className="mt-8 border-t border-line pt-5">
                <dt className="eyebrow text-muted">Composition</dt>
                <dd className="mt-2 text-[14px]">{product.materials}</dd>
              </dl>
              <Link href={`/products/${product.slug}`} className="eyebrow link mt-6">
                Full details →
              </Link>
            </>
          )}
        </div>
      </div>

      {/* The rest of the look, for quick switching */}
      <div className="mt-12 border-t border-line pt-6">
        <p className="eyebrow text-muted">Also in this look</p>
        <ul className="mt-4 grid grid-cols-5 gap-2">
          {look.pieces.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onIndex(i)}
                aria-label={p.name}
                aria-current={i === index}
                className={`relative block aspect-square w-full bg-mist transition-opacity duration-300 ${
                  i === index ? "ring-1 ring-ink" : "opacity-60 hover:opacity-100"
                }`}
              >
                <Image src={p.image} alt="" fill sizes="80px" className="photo object-contain p-2" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}
