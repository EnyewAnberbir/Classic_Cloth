"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { lockScroll, scrollToY } from "@/components/motion/smooth-scroll";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";
import { useSettings } from "@/components/settings/settings-provider";
import { passage } from "./passage";
import type { Film as FilmEngine } from "./scene";

const EASE = [0.16, 1, 0.3, 1] as const;
const ARRIVED = 0.885;
/** The frame shown, still, when motion is reduced: the establishing shot. */
const STILL = 0;

type Mode = "loading" | "film" | "poster";

/*
 * The home page opens on a film the reader plays with the scroll wheel.
 * The 3D scene lives in ./scene and is loaded on demand; this component pins
 * it, feeds it the scroll position, and lays the titles over it.
 */
export function Film() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const { home } = useSettings();
  const reduce = usePrefersReducedMotion();
  const reduceRef = useRef(reduce);
  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  const [mode, setMode] = useState<Mode>("loading");
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // The progress actually on screen: eased towards the scroll position inside the render loop.
  const shown = useMotionValue(0);
  const entry = useMotionValue(0);
  const [entering, setEntering] = useState(false);
  const [arrived, setArrived] = useState(false);

  useMotionValueEvent(shown, "change", (p) => {
    const a = p > ARRIVED;
    setArrived((was) => (was === a ? was : a));
  });

  // Ready the showroom while the figure is still walking up to the door.
  useEffect(() => {
    if (arrived) router.prefetch("/showroom");
  }, [arrived, router]);

  // Keep the header clear while the film is on screen.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      document.documentElement.toggleAttribute("data-cinema", e.isIntersecting);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      document.documentElement.removeAttribute("data-cinema");
    };
  }, []);

  /* The render loop. */
  useEffect(() => {
    const el = canvas.current;
    const host = section.current;
    if (!el || !host) return;
    let film: FilmEngine | null = null;
    let raf = 0;
    let disposed = false;
    let visible = true;
    let current = 0;
    let lastDrawn = -1;
    let lastEntry = -1;
    let lastMs = 0;
    const low = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4;

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(host);

    const size = () => {
      if (!film) return;
      const r = el.getBoundingClientRect();
      film.resize(r.width, r.height);
      lastDrawn = -1;
    };
    window.addEventListener("resize", size);

    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (!film || !visible) return;
      const still = reduceRef.current;
      const target = still ? STILL : scrollYProgress.get();
      // Frame-rate independent easing towards the scroll position.
      const dt = Math.min(0.1, lastMs ? (ms - lastMs) / 1000 : 0.016);
      lastMs = ms;
      current += (target - current) * (still ? 1 : 1 - Math.exp(-dt * 5));
      if (Math.abs(target - current) < 0.00005) current = target;
      shown.set(current);
      const e = entry.get();
      // The faint handheld breath keeps the frame alive on capable machines; otherwise draw on change.
      const idle = current === lastDrawn && e === lastEntry;
      if (idle && (still || low)) return;
      film.frame(current, e, still ? 0 : ms / 1000);
      lastDrawn = current;
      lastEntry = e;
    };

    import("./scene")
      .then(async ({ createFilm, canRenderWebGL }) => {
        if (disposed) return;
        if (!canRenderWebGL()) {
          setMode("poster");
          return;
        }
        // Building the set holds the main thread for a moment (shader compilation on the GPU
        // driver). Do it behind the intro curtain when that is up; otherwise let the page's
        // entrance land first, so the header and titles are always on screen meanwhile.
        const curtain = !!document.querySelector("[data-preloader]")?.checkVisibility?.();
        await new Promise<void>((resolve) => setTimeout(resolve, curtain ? 0 : 1100));
        await new Promise<void>((resolve) =>
          "requestIdleCallback" in window ? requestIdleCallback(() => resolve(), { timeout: 400 }) : resolve(),
        );
        if (disposed) return;
        const built = await createFilm(el, { quality: low ? "low" : "high" });
        if (disposed) {
          built.dispose();
          return;
        }
        film = built;
        size();
        current = reduceRef.current ? STILL : scrollYProgress.get();
        setMode("film");
        raf = requestAnimationFrame(loop);
      })
      .catch(() => !disposed && setMode("poster"));

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", size);
      film?.dispose();
    };
  }, [scrollYProgress, shown, entry]);

  // Never leave the page locked if we unmount mid-transition.
  useEffect(() => () => lockScroll(false), []);

  const enter = async () => {
    if (entering) return;
    setEntering(true);
    router.prefetch("/showroom");
    lockScroll(true);
    await animate(entry, 1, { duration: 3.8, ease: [0.45, 0, 0.35, 1] });
    passage.active = true;
    lockScroll(false);
    router.push("/showroom");
  };

  /** Lets keyboard and impatient readers past the film. */
  const skip = () => {
    const el = section.current;
    if (!el) return;
    scrollToY(el.getBoundingClientRect().bottom + window.scrollY, 2.4);
  };

  const veil = useTransform(entry, [0.6, 0.95], [0, 1]);
  const still = reduce || mode === "poster";

  return (
    <section
      ref={section}
      aria-label="The Approach, a short film"
      className={`relative bg-[#e6e6e3] ${still ? "h-svh min-h-[600px]" : "h-[560vh] md:h-[720vh]"}`}
    >
      <div className="sticky top-0 h-svh min-h-[600px] overflow-hidden">
        <canvas
          ref={canvas}
          aria-hidden
          className={`absolute inset-0 h-full w-full ${mode === "poster" ? "hidden" : ""}`}
        />

        {/* The set fades up out of the paper once the first frame is ready. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-paper"
          initial={false}
          animate={{ opacity: mode === "loading" ? 1 : 0 }}
          transition={{ duration: 1.6, ease: EASE }}
        />

        {mode === "poster" && <Poster />}

        {/* Lens: a soft vignette and paper light at top and bottom so the titles read. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 90% at 50% 45%, transparent 55%, rgb(11 11 11 / 0.22) 100%), linear-gradient(to bottom, rgb(255 255 255 / 0.55), transparent 22%, transparent 70%, rgb(255 255 255 / 0.6))",
          }}
        />
        <div
          aria-hidden
          className="film-grain pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-multiply"
        />

        {still ? (
          <StillTitles />
        ) : (
          <>
            <Opening progress={shown} />
            <Chapter
              progress={shown}
              range={[0.13, 0.17, 0.29, 0.33]}
              className="bottom-24 left-5 md:bottom-16 md:left-10"
            >
              <p className="eyebrow text-muted">{home.chapter1_eyebrow}</p>
              <p className="mt-3 max-w-[22rem] font-serif text-2xl leading-tight md:text-3xl">{home.chapter1_text}</p>
            </Chapter>
            <Chapter
              progress={shown}
              range={[0.38, 0.42, 0.52, 0.56]}
              className="bottom-24 left-5 md:bottom-16 md:left-10"
            >
              <p className="eyebrow text-muted">{home.chapter2_eyebrow}</p>
              <p className="mt-3 font-serif text-[clamp(2.4rem,6vw,5.5rem)] italic leading-[0.95] tracking-[-0.02em]">
                {home.chapter2_text}
              </p>
            </Chapter>
            <Chapter
              progress={shown}
              range={[0.6, 0.64, 0.74, 0.79]}
              className="bottom-24 right-5 text-right md:bottom-16 md:right-10"
            >
              <p className="eyebrow text-muted">{home.chapter3_eyebrow}</p>
              <p className="mt-3 max-w-[14ch] font-serif text-[clamp(2.4rem,6vw,5.5rem)] leading-[0.95] tracking-[-0.02em] md:ml-auto">
                {home.chapter3_text}
              </p>
            </Chapter>
            <Timecode progress={shown} />
            <button
              onClick={skip}
              className="eyebrow link absolute right-5 top-24 z-10 text-muted md:right-10 md:top-28"
            >
              Skip the film ↓
            </button>
          </>
        )}

        {/* The invitation, once the figure has reached the door. */}
        <AnimatePresence>
          {(arrived || still) && !entering && mode !== "loading" && (
            <motion.div
              key="enter"
              className="absolute inset-x-0 bottom-[7svh] z-10 flex justify-center px-5 md:bottom-16 md:justify-end md:px-10"
              initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.5 } }}
              transition={{ duration: 1.4, delay: still ? 0.6 : 0.25, ease: EASE }}
            >
              <div className="flex flex-col items-center bg-paper/75 px-8 pb-8 pt-7 text-center backdrop-blur-md md:px-14">
                <p className="eyebrow text-muted">{home.door_eyebrow}</p>
                <p className="mt-3 font-serif text-3xl leading-none md:text-4xl">{home.door_title}</p>
                {still ? (
                  <Link href="/showroom" className="btn btn-solid mt-6 whitespace-nowrap px-8 md:px-10">
                    {home.door_cta}
                  </Link>
                ) : (
                  <button onClick={enter} className="btn btn-solid group mt-6 whitespace-nowrap px-8 md:px-10">
                    <span>{home.door_cta}</span>
                    <span
                      aria-hidden
                      className="ml-3 inline-block transition-transform duration-500 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The light of the doorway, held over the hand-off to the showroom. */}
      <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[86] bg-paper" style={{ opacity: veil }} />
    </section>
  );
}

/* ───────────────────────────── titles ───────────────────────────── */

function Opening({ progress }: { progress: MotionValue<number> }) {
  const { home } = useSettings();
  const opacity = useTransform(progress, [0, 0.05], [1, 0]);
  const y = useTransform(progress, [0, 0.05], [0, -24]);
  const hint = useTransform(progress, [0, 0.02], [1, 0]);
  return (
    <>
      <motion.div className="absolute bottom-20 left-5 z-10 md:bottom-14 md:left-10" style={{ opacity, y }}>
        <motion.p
          className="eyebrow text-ink/60"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.6, ease: EASE }}
        >
          {home.eyebrow}
        </motion.p>
        <h1 className="mt-4 overflow-hidden font-serif text-[clamp(3.6rem,11vw,10.5rem)] leading-[0.86] tracking-[-0.03em]">
          <motion.span
            className="block"
            initial={{ y: "105%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 1.6, delay: 0.4, ease: EASE }}
          >
            {home.title}
          </motion.span>
        </h1>
      </motion.div>
      <motion.div
        className="absolute bottom-20 right-5 z-10 hidden flex-col items-center gap-4 md:right-10 md:flex"
        style={{ opacity: hint }}
        aria-hidden
      >
        <span className="eyebrow [writing-mode:vertical-rl]">Scroll to walk</span>
        <span className="relative block h-16 w-px overflow-hidden bg-ink/15">
          <motion.span
            className="absolute inset-x-0 top-0 h-1/2 bg-ink"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
          />
        </span>
      </motion.div>
      <motion.p
        className="eyebrow absolute inset-x-0 bottom-8 z-10 text-center text-ink/60 md:hidden"
        style={{ opacity: hint }}
        aria-hidden
      >
        Scroll to walk
      </motion.p>
    </>
  );
}

function Chapter({
  progress,
  range,
  className,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number, number, number];
  className: string;
  children: React.ReactNode;
}) {
  const opacity = useTransform(progress, range, [0, 1, 1, 0]);
  const y = useTransform(progress, range, [28, 0, 0, -20]);
  const blur = useTransform(progress, range, ["blur(8px)", "blur(0px)", "blur(0px)", "blur(6px)"]);
  return (
    <motion.div className={`pointer-events-none absolute z-10 ${className}`} style={{ opacity, y, filter: blur }}>
      {children}
    </motion.div>
  );
}

/** A reel counter in the corner: the film is a minute long, and you hold the projector. */
function Timecode({ progress }: { progress: MotionValue<number> }) {
  const code = useTransform(progress, (p) => {
    const frames = Math.round(p * 60 * 24);
    const s = Math.floor(frames / 24);
    const f = frames % 24;
    return `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
  });
  const rail = useTransform(progress, [0, 1], [0, 1]);
  const fade = useTransform(progress, [0, 0.04, ARRIVED - 0.02, ARRIVED], [0, 1, 1, 0]);
  return (
    <motion.div
      aria-hidden
      className="absolute bottom-8 left-5 right-5 z-10 hidden items-center gap-6 md:bottom-7 md:left-10 md:right-10 md:flex"
      style={{ opacity: fade }}
    >
      <span className="eyebrow text-ink/60">Reel 01</span>
      <span className="relative h-px flex-1 bg-ink/15">
        <motion.span className="absolute inset-0 origin-left bg-ink" style={{ scaleX: rail }} />
      </span>
      <motion.span className="eyebrow tabular-nums">{code}</motion.span>
    </motion.div>
  );
}

function StillTitles() {
  const { home } = useSettings();
  return (
    <div className="absolute inset-x-5 top-[17svh] z-10 md:inset-x-auto md:bottom-14 md:left-10 md:top-auto">
      <p className="eyebrow text-ink/60">{home.eyebrow}</p>
      <h1 className="mt-4 font-serif text-[clamp(3.4rem,11vw,10.5rem)] leading-[0.86] tracking-[-0.03em]">{home.title}</h1>
    </div>
  );
}

/** Without WebGL: the look itself, standing in the light. */
function Poster() {
  const { home } = useSettings();
  return (
    <div className="absolute inset-0 bg-mist">
      <div className="photo absolute inset-x-0 bottom-0 top-[30svh] md:top-[28svh]">
        <Image
          src={home.poster_image}
          alt={home.chapter1_text}
          fill
          sizes="(max-width: 768px) 80vw, 30vw"
          className="object-contain object-bottom"
          loading="eager"
          fetchPriority="high"
        />
      </div>
    </div>
  );
}
