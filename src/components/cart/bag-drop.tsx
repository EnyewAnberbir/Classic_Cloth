"use client";

import { animate, motion, useMotionValue, type Easing, type MotionValue } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";
import { useSettings } from "@/components/settings/settings-provider";
import { onDrop, type Drop } from "./cart-store";

/**
 * The shopping bag: when a piece is added with its place on the page, a paper bag printed
 * with the store's name rises beneath it, the piece drops in, and the bag flies up to the header's
 * bag. The count and the drawer follow once it lands (see cart.add).
 */
export function BagDrop() {
  const reduce = usePrefersReducedMotion();
  const [flights, setFlights] = useState<Drop[]>([]);

  useEffect(
    () =>
      onDrop((drop) => {
        if (reduce) drop.land();
        else setFlights((f) => [...f, drop]);
      }),
    [reduce],
  );

  if (!flights.length) return null;
  // On the body, so the piece can blend with the page like every product photograph.
  return createPortal(
    flights.map((d) => <Flight key={d.id} drop={d} onDone={() => setFlights((f) => f.filter((x) => x.id !== d.id))} />),
    document.body,
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The photograph the visitor is looking at inside `from`: the most visible one. */
function shownImage(from: HTMLElement) {
  const imgs = from instanceof HTMLImageElement ? [from] : [...from.querySelectorAll("img")];
  let best: HTMLImageElement | null = null;
  let seen = 0.05;
  for (const img of imgs) {
    const r = img.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    let o = 1;
    for (let el: HTMLElement | null = img; el && o > 0; el = el.parentElement) {
      o *= Number(getComputedStyle(el).opacity);
      if (el === from) break;
    }
    if (o > seen) {
      best = img;
      seen = o;
    }
  }
  return best;
}

type Plan = ReturnType<typeof plan>;

/** Where everything goes, in window pixels. */
function plan(drop: Drop) {
  const img = shownImage(drop.from);
  const rect = (img ?? drop.from).getBoundingClientRect();
  const look = img ? getComputedStyle(img) : null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // The bag: about half the piece's width, standing at its foot, always in view.
  const w = clamp(rect.width * 0.46, 112, 240);
  const h = w * 1.06;
  const handle = w * 0.42;
  const cx = clamp(rect.left + rect.width / 2, w / 2 + 12, vw - w / 2 - 12);
  const bottom = clamp(rect.bottom + h * 0.06, h + handle + 24, vh - 16);
  const top = bottom - h;

  // The piece ends inside, its top showing above the bag's mouth.
  const s = Math.min((w * 0.8) / rect.width, (w * 1.3) / rect.height);
  const endTop = top - w * 0.34;
  const dx = cx - (rect.left + rect.width / 2);
  const dy = endTop + (s * rect.height) / 2 - (rect.top + rect.height / 2);

  // Then the whole bag goes to the header's bag.
  const target = document.querySelector<HTMLElement>("[data-bag-target]")?.getBoundingClientRect();
  const tx = target && target.width ? target.left + target.width / 2 : cx;
  const ty = target && target.width ? target.top + target.height / 2 : -h;

  return {
    src: img?.currentSrc || img?.src || drop.image || null,
    rect,
    fit: {
      objectFit: (look?.objectFit as CSSProperties["objectFit"]) ?? "contain",
      objectPosition: look?.objectPosition ?? "50% 50%",
      padding: look?.padding ?? "0",
    },
    w,
    h,
    handle,
    cx,
    top,
    bottom,
    item: { s, dx, dy },
    fly: { x: tx - cx, y: ty - (top + h / 2) },
  };
}

function Flight({ drop, onDone }: { drop: Drop; onDone: () => void }) {
  // Measured once, as the button is pressed.
  const [p] = useState(() => plan(drop));

  // The whole bag, for the flight to the header.
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const gs = useMotionValue(1);
  const go = useMotionValue(1);
  // The bag rising, and its little squash as the piece lands.
  const rise = useMotionValue(36);
  const shown = useMotionValue(0);
  const sx = useMotionValue(0.94);
  const sy = useMotionValue(0.94);
  const sway = useMotionValue(0);
  // The piece.
  const ix = useMotionValue(0);
  const iy = useMotionValue(0);
  const is = useMotionValue(1);
  const ir = useMotionValue(0);

  useEffect(() => {
    let live = true;
    const img = shownImage(drop.from);
    // The piece leaves its place on the page while it is in the bag, as in a shop window.
    if (img) {
      img.style.transition = "none";
      img.style.opacity = "0";
    }
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    void (async () => {
      animate(rise, 0, { type: "spring", stiffness: 240, damping: 20 });
      animate(shown, 1, { duration: 0.25 });
      animate(sx, 1, { type: "spring", stiffness: 240, damping: 18 });
      animate(sy, 1, { type: "spring", stiffness: 240, damping: 18 });
      await wait(140);
      if (!live) return;

      // A small lift, then it falls in, shrinking as it goes.
      const fall = { duration: 0.72, times: [0, 0.22, 1], ease: ["easeOut", [0.55, 0, 0.8, 0.2]] as Easing[] };
      void animate(ix, [0, 0, p.item.dx], fall);
      void animate(is, [1, 1.03, p.item.s], fall);
      void animate(ir, [0, -3, 2], fall);
      await animate(iy, [0, -14, p.item.dy], fall);
      if (!live) return;

      // It lands: the bag gives, the handles swing, the piece settles.
      void animate(sy, [1, 0.92, 1.03, 1], { duration: 0.5, ease: "easeOut" });
      void animate(sx, [1, 1.05, 0.99, 1], { duration: 0.5, ease: "easeOut" });
      void animate(sway, [0, -10, 7, -3, 0], { duration: 1, ease: "easeOut" });
      void animate(ir, 0, { duration: 0.4 });
      void animate(iy, [p.item.dy, p.item.dy + p.w * 0.05, p.item.dy], { duration: 0.45, ease: "easeOut" });
      await wait(900);
      if (!live) return;

      // Off to the header's bag.
      const fly = { duration: 0.6, ease: [0.55, 0, 0.85, 0.25] as Easing };
      void animate(gx, p.fly.x, fly);
      void animate(gs, 0.12, fly);
      void animate(go, [1, 1, 0], { duration: 0.6, times: [0, 0.65, 1] });
      await animate(gy, p.fly.y, fly);
      if (!live) return;
      drop.land();
      if (img) {
        img.style.transition = "opacity 0.6s ease";
        img.style.opacity = "";
      }
      onDone();
    })();

    // Torn down mid-flight: the piece comes back; the cart lands it on its own (cart.add).
    return () => {
      live = false;
      if (img) img.style.opacity = "";
    };
    // Runs once per flight; the motion values never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const group = { x: gx, y: gy, scale: gs, opacity: go, transformOrigin: `${p.cx}px ${p.top + p.h / 2}px` };
  const bag = { y: rise, opacity: shown, scaleX: sx, scaleY: sy, transformOrigin: `${p.cx}px ${p.bottom}px` };

  return (
    <>
      {/* Behind the piece: the shadow, the back of the bag and its far handle */}
      <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[90]" style={group}>
        <motion.div className="absolute inset-0" style={bag}>
          <BagBack p={p} sway={sway} />
        </motion.div>
      </motion.div>

      {/* The piece, blending into the page like every product photograph */}
      {p.src && (
        <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[90] mix-blend-multiply" style={group}>
          <motion.img
            src={p.src}
            alt=""
            className="absolute max-w-none"
            style={{
              left: p.rect.left,
              top: p.rect.top,
              width: p.rect.width,
              height: p.rect.height,
              ...p.fit,
              x: ix,
              y: iy,
              scale: is,
              rotate: ir,
            }}
          />
        </motion.div>
      )}

      {/* In front of it: the near side, the front with its name, and the near handle */}
      <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[90]" style={group}>
        <motion.div className="absolute inset-0" style={bag}>
          <BagFront p={p} sway={sway} />
        </motion.div>
      </motion.div>
    </>
  );
}

/* ───────────── the bag, drawn ───────────── */

// Seen from a little above and to the left: the back stands higher, the left side shows.
const side = (p: Plan) => p.w * 0.08;
const lift = (p: Plan) => p.w * 0.05;
const frontWidth = (p: Plan) => p.w - side(p);

/** A rope handle between two eyelets, swinging about them. */
function Handle({ x0, x1, y, height, sway, width }: { x0: number; x1: number; y: number; height: number; sway: MotionValue<number>; width: number }) {
  const pad = 6;
  const left = x0 - pad;
  const top = y - height - pad;
  const w = x1 - x0 + pad * 2;
  const h = height + pad * 2;
  const ex = x0 - left;
  const ey = y - top;
  return (
    <motion.svg
      className="absolute overflow-visible"
      style={{ left, top, width: w, height: h, rotate: sway, transformOrigin: `${w / 2}px ${ey}px` }}
      viewBox={`0 0 ${w} ${h}`}
    >
      <path
        d={`M ${ex} ${ey} C ${ex - 2} ${ey - height * 0.9}, ${w - ex + 2} ${ey - height * 0.9}, ${w - ex} ${ey}`}
        fill="none"
        stroke="#161615"
        strokeWidth={width}
        strokeLinecap="round"
      />
      {[ex, w - ex].map((x) => (
        <circle key={x} cx={x} cy={ey} r={width * 1.15} fill="#f5f4f1" stroke="#2a2a28" strokeWidth={width * 0.6} />
      ))}
    </motion.svg>
  );
}

function BagBack({ p, sway }: { p: Plan; sway: MotionValue<number> }) {
  const g = side(p);
  const d = lift(p);
  const x0 = p.cx - p.w / 2;
  const backW = p.w - g;
  return (
    <>
      {/* Where it stands */}
      <span
        className="absolute rounded-[50%]"
        style={{
          left: p.cx - p.w * 0.6,
          top: p.bottom - p.w * 0.06,
          width: p.w * 1.2,
          height: p.w * 0.14,
          background: "radial-gradient(closest-side, rgba(20,20,18,0.22), rgba(20,20,18,0))",
        }}
      />
      {/* The inside of the back, seen over the front's edge */}
      <span
        className="absolute"
        style={{
          left: x0,
          top: p.top - d,
          width: backW,
          height: p.h,
          background: "linear-gradient(180deg, #e9e7e2 0%, #dedcd6 30%, #d6d4ce 100%)",
          boxShadow: "inset 0 1px 0 #f7f6f3",
        }}
      />
      <Handle x0={x0 + backW * 0.32} x1={x0 + backW * 0.68} y={p.top - d + p.w * 0.045} height={p.handle} sway={sway} width={Math.max(1.6, p.w * 0.013)} />
    </>
  );
}

function BagFront({ p, sway }: { p: Plan; sway: MotionValue<number> }) {
  // The name as set in the dashboard (Content → Brand), sized to sit inside the front.
  const name = useSettings().brand.name;
  const type = frontWidth(p) * Math.min(0.112, 1.46 / Math.max(1, name.length));
  const g = side(p);
  const d = lift(p);
  const x0 = p.cx - p.w / 2;
  const frontL = x0 + g;
  const frontW = p.w - g;
  return (
    <>
      {/* The near side, folded in shadow */}
      <svg className="absolute overflow-visible" style={{ left: x0, top: p.top - d, width: g, height: p.h + d }} viewBox={`0 0 ${g} ${p.h + d}`}>
        <defs>
          <linearGradient id="bag-side" x1="0" x2="1">
            <stop offset="0" stopColor="#dcdad4" />
            <stop offset="1" stopColor="#ecebe7" />
          </linearGradient>
        </defs>
        <polygon points={`0,0 ${g},${d} ${g},${p.h + d} 0,${p.h}`} fill="url(#bag-side)" />
        <line x1={g * 0.5} y1={d * 0.5} x2={g * 0.5} y2={p.h + d * 0.5} stroke="rgba(0,0,0,0.06)" strokeWidth={1} />
      </svg>

      {/* The front, with the name */}
      <span
        className="absolute flex flex-col items-center justify-center"
        style={{
          left: frontL,
          top: p.top,
          width: frontW,
          height: p.h,
          background: "linear-gradient(100deg, #f1f0ec 0%, #ffffff 16%, #fdfdfb 72%, #f2f1ed 100%)",
          boxShadow: "0 14px 28px -18px rgba(20,20,18,0.45), inset 0 -1px 0 rgba(0,0,0,0.04)",
          paddingTop: p.h * 0.12,
        }}
      >
        {/* The folded hem along the top */}
        <span className="absolute inset-x-0 top-0" style={{ height: p.h * 0.1, borderBottom: "1px solid rgba(0,0,0,0.05)", background: "linear-gradient(180deg, #fbfbf9, #f6f5f2)" }} />
        <span className="whitespace-nowrap font-serif leading-none text-ink" style={{ fontSize: type, letterSpacing: "0.2em", marginRight: "-0.2em" }}>
          {name}
        </span>
        <span className="mt-[0.9em] block bg-ink/50" style={{ width: frontW * 0.16, height: 1, fontSize: type }} />
      </span>

      <Handle x0={frontL + frontW * 0.3} x1={frontL + frontW * 0.7} y={p.top + p.w * 0.055} height={p.handle * 0.92} sway={sway} width={Math.max(1.8, p.w * 0.015)} />
    </>
  );
}
