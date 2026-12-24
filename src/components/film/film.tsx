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
import { Fragment, useEffect, useRef, useState } from "react";
import { jumpToY, lockScroll, scrollToY } from "@/components/motion/smooth-scroll";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";
import { useSettings } from "@/components/settings/settings-provider";
import { GREET, SAY, within } from "./greeting";
import { holdFrame, holding, inPassage, passage } from "./passage";
import type { Film as FilmEngine, ScreenBox } from "./scene";

const EASE = [0.16, 1, 0.3, 1] as const;
const ARRIVED = 0.885;
/** Where the film, playing by itself, comes to rest: just past the door's invitation. */
const DOOR = 0.9;
/** Seconds the whole approach takes when the film plays by itself. */
const WALK_SECONDS = 14;
/** The length of the reel on the corner counter, reached as the figure arrives at the door. */
const REEL_SECONDS = 20;
/** How long the reader rests on the opening frame before the film plays by itself. */
const START_AFTER_MS = 2500;
/** From the set fading up to the figure turning round to greet the reader. */
const GREET_LEAD_MS = 900;
/** Through the door: how far into the entry the welcome is written, and how long it is held. */
const WELCOME_AT = 0.64;
const WELCOME_HOLD_MS = 1300;
/** How long after the reader lets go, mid-film, before it plays on. */
const RESUME_AFTER_MS = 6000;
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
  // The ring on the scroll cue fills while the film waits to play by itself.
  const countdown = useMotionValue(0);
  const play = useRef<(() => void) | null>(null);
  const playWhenReady = useRef(false);
  // The doorway's place on screen, from the render loop, and the invitation laid on it.
  const doorBox = useRef<ScreenBox | null>(null);
  const doorEl = useRef<HTMLDivElement | null>(null);
  const enteringRef = useRef(false);
  // The built scene, for the snapshot held over the hand-off to the showroom.
  const engine = useRef<FilmEngine | null>(null);
  // The figure's greeting: when it started (a rAF timestamp, 0 before), the line it is saying,
  // and where its head is on screen, so the line is written beside it.
  const greetFrom = useRef(0);
  const [line, setLine] = useState<Line>(null);
  const lineRef = useRef<Line>(null);
  const headAt = useRef<{ x: number; y: number } | null>(null);
  const lineEl = useRef<HTMLDivElement | null>(null);
  // Through the door, the welcome, held over the hand-off with the last frame.
  const [welcome, setWelcome] = useState(false);
  const welcomeEl = useRef<HTMLDivElement | null>(null);

  useMotionValueEvent(shown, "change", (p) => {
    const a = p > ARRIVED;
    setArrived((was) => (was === a ? was : a));
  });
  useMotionValueEvent(entry, "change", (e) => {
    const w = e >= WELCOME_AT;
    setWelcome((was) => (was === w ? was : w));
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
      const greet = still || !greetFrom.current ? 0 : Math.max(0, (ms - greetFrom.current) / 1000);
      // A moment past the end, so the figure is drawn settled, facing the house again.
      const greeting = greet > 0 && greet < GREET.end + 0.25;
      // The faint handheld breath keeps the frame alive on capable machines; otherwise draw on change.
      const idle = current === lastDrawn && e === lastEntry && !greeting;
      if (idle && (still || low)) return;
      film.frame(current, e, still ? 0 : ms / 1000, greet);
      doorBox.current = film.door();
      paintDoor(doorEl.current, doorBox.current);
      // The figure speaks only while it faces the reader: not once they have begun to scroll.
      const say: Line =
        greeting && current < 0.02
          ? within(greet, SAY.welcome)
            ? "welcome"
            : within(greet, SAY.come)
              ? "come"
              : null
          : null;
      if (say !== lineRef.current) {
        lineRef.current = say;
        setLine(say);
      }
      if (say) {
        headAt.current = film.head();
        paintLine(lineEl.current, headAt.current);
      }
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
        engine.current = built;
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
      engine.current = null;
      film?.dispose();
    };
  }, [scrollYProgress, shown, entry]);

  /*
   * The film plays by itself. When the reader rests on it for a moment, the page scrolls on at a
   * steady walking pace and comes to rest at the door. Any wheel, touch, key or click hands the
   * film straight back; a while after the reader lets go, it walks on from wherever they left it.
   */
  useEffect(() => {
    const host = section.current;
    if (mode !== "film" || reduce || entering || !host) return;
    let timer = 0;
    let raf = 0;
    let ring: ReturnType<typeof animate> | null = null;
    let y = 0; // where the walk has put the page, kept fractional
    let speed = 0; // px per second
    let lastMs = 0;

    const span = () => host.offsetHeight - window.innerHeight;
    const doorY = () => host.getBoundingClientRect().top + window.scrollY + span() * DOOR;
    const beforeDoor = () => scrollYProgress.get() < DOOR - 0.002;
    const curtain = () => !!document.querySelector("[data-preloader]")?.checkVisibility?.();
    // The menu, the bag or another dialog is open: the film is not what the reader is looking at.
    const held = () =>
      curtain() || document.documentElement.style.overflow === "hidden" || !!document.querySelector('[role="dialog"]');

    const halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const disarm = () => {
      clearTimeout(timer);
      ring?.stop();
      ring = null;
    };

    const step = (ms: number) => {
      // A generous cap keeps the pace true on slow machines without leaping after a stall.
      const dt = Math.min(0.25, lastMs ? (ms - lastMs) / 1000 : 1 / 60);
      lastMs = ms;
      // The page was held, or moved some other way (a scrollbar drag): hand it back.
      if (held() || Math.abs(window.scrollY - y) > 8) {
        halt();
        arm(RESUME_AFTER_MS);
        return;
      }
      const goal = doorY();
      const cruise = (span() * DOOR) / WALK_SECONDS;
      // Set off briskly, and ease off over the last second as the figure reaches the door.
      const want = cruise * Math.min(1, Math.max(0.15, (goal - y) / cruise));
      speed += (want - speed) * (1 - Math.exp(-dt * 3.5));
      y = Math.min(goal, y + speed * dt);
      jumpToY(y);
      if (goal - y < 0.5) {
        halt();
        return;
      }
      raf = requestAnimationFrame(step);
    };

    const walk = () => {
      disarm();
      halt();
      if (held() || !beforeDoor()) return;
      y = window.scrollY;
      speed = 0;
      lastMs = 0;
      raf = requestAnimationFrame(step);
    };

    function arm(delay: number, greet = false) {
      disarm();
      countdown.set(0);
      // Count from the moment the film can be seen, not from behind the intro curtain.
      if (curtain()) {
        timer = window.setTimeout(() => arm(delay, greet), 300);
        return;
      }
      // The figure greets the reader first; the film sets off once it has turned back to the house.
      if (greet) greetFrom.current = performance.now() + GREET_LEAD_MS;
      if (scrollYProgress.get() < 0.02) ring = animate(countdown, 1, { duration: delay / 1000, ease: "linear" });
      const go = () => {
        if (held()) timer = window.setTimeout(go, 1000);
        else walk();
      };
      timer = window.setTimeout(go, delay);
    }

    const takeOver = () => {
      halt();
      arm(RESUME_AFTER_MS);
    };
    const kinds = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const opts = { capture: true, passive: true } as const;
    kinds.forEach((k) => window.addEventListener(k, takeOver, opts));

    play.current = walk;
    if (playWhenReady.current) {
      playWhenReady.current = false;
      walk();
    } else if (!greetFrom.current && scrollYProgress.get() < 0.02) {
      arm(GREET_LEAD_MS + GREET.end * 1000 + 250, true);
    } else {
      arm(START_AFTER_MS);
    }

    return () => {
      halt();
      disarm();
      kinds.forEach((k) => window.removeEventListener(k, takeOver, opts));
      play.current = null;
    };
  }, [mode, reduce, entering, scrollYProgress, countdown]);

  /** The scroll cue, pressed: play the film now (or as soon as it has loaded). */
  const playNow = () => {
    if (play.current) play.current();
    else playWhenReady.current = true;
  };

  // Never leave the page locked if we unmount mid-transition.
  useEffect(() => () => lockScroll(false), []);

  /*
   * With cacheComponents, Next keeps this page alive but hidden while the reader is in the
   * showroom, and brings it back, state and all, if they return. Its effects are torn down on the
   * way out (the render loop disposes the set), so leave the film as it should greet a returning
   * reader: the set rebuilt behind the paper, the door closed, ready to be entered again.
   */
  useEffect(
    () => () => {
      enteringRef.current = false;
      entry.set(0);
      setEntering(false);
      setWelcome(false);
      setMode("loading");
      // The greeting plays again for a reader who comes back to the top of the film.
      greetFrom.current = 0;
      lineRef.current = null;
      setLine(null);
      if (!holding()) inPassage(false);
    },
    [entry],
  );

  const enter = async () => {
    // A ref, not the state: the Enter key and a click can land in the same tick.
    if (enteringRef.current) return;
    enteringRef.current = true;
    setEntering(true);
    inPassage(true);
    router.prefetch("/showroom");
    lockScroll(true);
    // Linear: the scene eases each part itself (the latch, the swing, the walk, the camera).
    // Past the threshold the welcome is written over the gallery (see WELCOME_AT)...
    await animate(entry, 1, { duration: 4.4, ease: "linear" });
    // ...and held a moment, to be read.
    await new Promise((resolve) => setTimeout(resolve, WELCOME_HOLD_MS));
    // Inside: hold this last frame, the welcome with it, over the page change, and the showroom
    // fades them away once it is on screen. No blank page in between, however long it takes.
    const last = engine.current?.snapshot();
    if (last) holdFrame(withLens(last), welcomeEl.current);
    passage.active = true;
    lockScroll(false);
    router.push("/showroom");
  };

  /** Lets keyboard and impatient readers straight to the door. */
  const skip = () => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + (el.offsetHeight - window.innerHeight) * DOOR, 1.8);
  };

  const still = reduce || mode === "poster";
  const invited = (arrived || still) && !entering && mode !== "loading";

  // At the door, the Enter key goes in, as the button does.
  const goIn = useRef<() => void>(() => {});
  useEffect(() => {
    goIn.current = still ? () => router.push("/showroom") : enter;
  });
  useEffect(() => {
    if (!invited) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      // Leave Enter alone on anything outside the film that answers to it: a link, a field, the bag.
      const focus = document.activeElement;
      const own = !focus || focus === document.body || !!section.current?.contains(focus);
      if (!own || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      goIn.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [invited]);

  return (
    <section
      ref={section}
      aria-label="The Approach, a short film"
      className={`relative bg-[#e6e6e3] ${still ? "h-svh min-h-[600px]" : "h-[300vh] md:h-[360vh]"}`}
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
            <Controls progress={shown} countdown={countdown} onPlay={playNow} onSkip={skip} />
            <Saying
              line={line}
              attach={(el) => {
                lineEl.current = el;
                paintLine(el, headAt.current);
              }}
            />
          </>
        )}

        {/* Through the door, the welcome, before the showroom. */}
        {welcome && !still && <Welcome attach={(el) => (welcomeEl.current = el)} />}

        {/* The invitation, laid on the door itself once the figure has reached it. */}
        <AnimatePresence>
          {invited && !still && (
            <DoorInvitation
              key="door"
              onEnter={enter}
              attach={(el) => {
                doorEl.current = el;
                paintDoor(el, doorBox.current);
              }}
            />
          )}
        </AnimatePresence>

        {/* Without the film, the invitation stands on its own. */}
        <AnimatePresence>
          {invited && still && (
            <motion.div
              key="enter"
              className="absolute inset-x-0 bottom-[7svh] z-10 flex justify-center px-5 md:bottom-16 md:justify-end md:px-10"
              initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.5 } }}
              transition={{ duration: 1.4, delay: 0.6, ease: EASE }}
            >
              <div className="flex flex-col items-center bg-paper/75 px-8 pb-8 pt-7 text-center backdrop-blur-md md:px-14">
                <p className="eyebrow text-muted">{home.door_eyebrow}</p>
                <p className="mt-3 font-serif text-3xl leading-none md:text-4xl">{home.door_title}</p>
                <Link href="/showroom" className="btn btn-solid mt-6 whitespace-nowrap px-8 md:px-10">
                  {home.door_cta}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/**
 * Paints the lens laid over the film (its vignette and paper light at top and bottom) onto a
 * snapshot, so the held frame matches what was on screen to the pixel.
 */
function withLens(frame: HTMLCanvasElement) {
  const ctx = frame.getContext("2d");
  if (!ctx) return frame;
  const { width: w, height: h } = frame;
  // radial-gradient(120% 90% at 50% 45%, transparent 55%, rgb(11 11 11 / 0.22) 100%)
  ctx.save();
  ctx.setTransform(1.2 * w, 0, 0, 0.9 * h, 0.5 * w, 0.45 * h);
  const vignette = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  vignette.addColorStop(0.55, "rgb(11 11 11 / 0)");
  vignette.addColorStop(1, "rgb(11 11 11 / 0.22)");
  ctx.fillStyle = vignette;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  // linear-gradient(to bottom, white 0.55, transparent 22%, transparent 70%, white 0.6)
  const light = ctx.createLinearGradient(0, 0, 0, h);
  light.addColorStop(0, "rgb(255 255 255 / 0.55)");
  light.addColorStop(0.22, "rgb(255 255 255 / 0)");
  light.addColorStop(0.7, "rgb(255 255 255 / 0)");
  light.addColorStop(1, "rgb(255 255 255 / 0.6)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  return frame;
}

/* ───────────────────────────── titles ───────────────────────────── */

function Opening({ progress }: { progress: MotionValue<number> }) {
  const { home } = useSettings();
  const opacity = useTransform(progress, [0, 0.05], [1, 0]);
  const y = useTransform(progress, [0, 0.05], [0, -24]);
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
    </>
  );
}

/* ──────────────────────────── controls ──────────────────────────── */

/**
 * On frosted paper so they read over any part of the set: top right, the way in (scroll, press,
 * or wait while the ring fills); top left, a way straight to the door for the whole approach.
 */
function Controls({
  progress,
  countdown,
  onPlay,
  onSkip,
}: {
  progress: MotionValue<number>;
  countdown: MotionValue<number>;
  onPlay: () => void;
  onSkip: () => void;
}) {
  const cue = useTransform(progress, [0, 0.02], [1, 0]);
  const cueVisibility = useTransform(progress, (p) => (p < 0.02 ? "visible" : "hidden"));
  const skip = useTransform(progress, [ARRIVED - 0.05, ARRIVED - 0.015], [1, 0]);
  const skipVisibility = useTransform(progress, (p) => (p < ARRIVED - 0.015 ? "visible" : "hidden"));
  const arrive = { initial: { opacity: 0, y: -12 }, animate: { opacity: 1, y: 0 } };
  return (
    <>
      <motion.div
        className="absolute right-5 top-20 z-20 md:right-10 md:top-24"
        {...arrive}
        transition={{ duration: 1.2, delay: 0.8, ease: EASE }}
      >
        <motion.button
          type="button"
          onClick={onPlay}
          style={{ opacity: cue, visibility: cueVisibility }}
          className="group flex h-16 items-center gap-4 rounded-full bg-paper/85 py-2 pl-2 pr-6 text-left shadow-[0_18px_40px_-20px_rgb(11_11_11/0.5)] ring-1 ring-ink/10 backdrop-blur-md"
        >
          <span className="relative grid size-12 shrink-0 place-items-center">
            {/* The ring fills while the film waits to play by itself. */}
            <svg aria-hidden viewBox="0 0 64 64" className="absolute -inset-1 size-[calc(100%+0.5rem)] -rotate-90 text-ink">
              <circle cx="32" cy="32" r="31" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1.5" />
              <motion.circle
                cx="32"
                cy="32"
                r="31"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{ pathLength: countdown }}
              />
            </svg>
            <span className="grid size-full place-items-center rounded-full bg-ink text-paper transition-transform duration-500 group-hover:scale-105">
              <motion.svg
                aria-hidden
                viewBox="0 0 16 16"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                animate={{ y: [-2, 3, -2] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" />
              </motion.svg>
            </span>
          </span>
          <span>
            <span className="eyebrow block text-ink">Scroll down</span>
            <span className="mt-1 block whitespace-nowrap text-xs text-ink/70">or wait, the film plays by itself</span>
          </span>
        </motion.button>
      </motion.div>
      {/* On phones the cue fills the top right, so the skip sits below it, still on the left. */}
      <motion.div
        className="absolute left-5 top-[9.75rem] z-20 md:left-10 md:top-[6.75rem]"
        {...arrive}
        transition={{ duration: 1.2, delay: 1, ease: EASE }}
      >
        <motion.button
          type="button"
          onClick={onSkip}
          style={{ opacity: skip, visibility: skipVisibility }}
          className="eyebrow group flex items-center gap-2.5 rounded-full bg-paper/85 px-5 py-3 text-ink shadow-[0_18px_40px_-20px_rgb(11_11_11/0.5)] ring-1 ring-ink/10 backdrop-blur-md transition-colors duration-500 hover:bg-ink hover:text-paper"
        >
          Skip to the door
          <span aria-hidden className="inline-block transition-transform duration-500 group-hover:translate-y-0.5">
            ↓
          </span>
        </motion.button>
      </motion.div>
    </>
  );
}

/* ────────────────────────── the greeting ────────────────────────── */

type Line = "welcome" | "come" | null;

const LINES = { welcome: "Welcome.", come: "Come, follow me." } as const;

/** Keeps the figure's line just above its head, where the render loop last saw it. */
function paintLine(el: HTMLElement | null, at: { x: number; y: number } | null) {
  if (!el || !at) return;
  el.style.setProperty("--say-x", `${at.x * 100}%`);
  el.style.setProperty("--say-y", `${at.y * 100}%`);
}

/**
 * What the figure says as it greets the reader, in a bubble over its head: "Welcome." as it waves,
 * "Come, follow me." as it beckons. Kept clear of the screen's edges on narrow phones.
 */
function Saying({ line, attach }: { line: Line; attach: (el: HTMLDivElement | null) => void }) {
  return (
    <div ref={attach} aria-hidden className="pointer-events-none absolute inset-0 z-10">
      <div
        className="absolute"
        style={{ left: "clamp(6.5rem, var(--say-x, 78%), calc(100% - 6.5rem))", top: "var(--say-y, 36%)" }}
      >
        <div className="absolute bottom-0 left-0 -translate-x-1/2 pb-3.5">
          <AnimatePresence mode="wait">
            {line && (
              <motion.p
                key={line}
                className="relative origin-bottom whitespace-nowrap rounded-full bg-paper px-5 py-2.5 font-serif text-xl italic leading-none text-ink shadow-[0_18px_40px_-18px_rgb(11_11_11/0.55)] ring-1 ring-ink/10 md:px-6 md:py-3 md:text-2xl"
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96, transition: { duration: 0.3, ease: EASE } }}
                transition={{ duration: 0.6, ease: EASE }}
              >
                {LINES[line]}
                {/* The bubble's tail, pointing down at the speaker. */}
                <span className="absolute left-1/2 top-full -mt-[7px] size-3 -translate-x-1/2 rotate-45 border-b border-r border-ink/10 bg-paper" />
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/**
 * Through the door: the welcome, written over the gallery as the camera follows the figure in,
 * and held over the page change into the showroom (passage.ts copies it there).
 */
function Welcome({ attach }: { attach: (el: HTMLDivElement | null) => void }) {
  const { brand } = useSettings();
  return (
    <div
      ref={attach}
      className="pointer-events-none absolute inset-x-0 top-[8%] z-30 flex flex-col items-center px-5 text-center"
    >
      <motion.p
        className="eyebrow text-ink/70"
        initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 1.1, delay: 0.1, ease: EASE }}
      >
        {brand.name}
      </motion.p>
      <h2 className="mt-4 overflow-hidden pb-[0.1em] font-serif text-[clamp(3.2rem,min(10vw,14svh),8rem)] leading-[0.92]">
        {/* The word rises into place and draws its letters in as it settles. */}
        <motion.span
          className="block"
          initial={{ y: "105%", letterSpacing: "0.14em" }}
          animate={{ y: "0%", letterSpacing: "-0.02em" }}
          transition={{ duration: 1.5, delay: 0.2, ease: EASE }}
        >
          Welcome
        </motion.span>
      </h2>
      <motion.span
        aria-hidden
        className="mt-4 block h-px w-24 origin-center bg-ink/40 md:w-32"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.2, delay: 0.7, ease: EASE }}
      />
    </div>
  );
}

/* ─────────────────────────── the door ─────────────────────────── */

/** Lays the invitation's box over the doorway, where the render loop last saw it. */
function paintDoor(el: HTMLElement | null, box: ScreenBox | null) {
  if (!el || !box) return;
  el.style.setProperty("--door-l", `${box.left * 100}%`);
  el.style.setProperty("--door-t", `${box.top * 100}%`);
  el.style.setProperty("--door-w", `${box.width * 100}%`);
  el.style.setProperty("--door-h", `${box.height * 100}%`);
}

const LIGHT = "rgb(255 248 235";

/**
 * The invitation, written in light on the door itself. The render loop keeps the box on the
 * doorway as the camera breathes; the words sit in the upper half of the door, above the
 * figure's head, and scale with the door (container units), so they fit on any screen.
 */
function DoorInvitation({ onEnter, attach }: { onEnter: () => void; attach: (el: HTMLDivElement | null) => void }) {
  const { home } = useSettings();
  const words = home.door_title.split(/\s+/).filter(Boolean);
  return (
    <motion.div
      ref={attach}
      className="pointer-events-none absolute inset-0 z-10"
      exit={{ opacity: 0, filter: "blur(6px)", transition: { duration: 0.7, ease: EASE } }}
    >
      <div
        className="absolute"
        style={{
          left: "var(--door-l, 41%)",
          top: "var(--door-t, 21%)",
          width: "var(--door-w, 18%)",
          height: "var(--door-h, 55%)",
        }}
      >
        {/* The door wakes: a wash of light from above, fading back so the words read on the oak. */}
        <motion.div
          aria-hidden
          className="absolute inset-0"
          style={{ background: `linear-gradient(to bottom, ${LIGHT} / 0.55), transparent 60%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.8, times: [0, 0.3, 1], ease: "easeInOut" }}
        />

        {/* A halo spilling round the frame, on three sides so it never washes over the figure. */}
        <motion.div
          aria-hidden
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, delay: 0.3, ease: EASE }}
        >
          <motion.div
            className="absolute inset-0 blur-md"
            animate={{ opacity: [1, 0.55, 1] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          >
            <span
              className="absolute inset-x-[-14%] bottom-full h-[14%]"
              style={{ background: `radial-gradient(ellipse at bottom, ${LIGHT} / 0.6), transparent 70%)` }}
            />
            <span
              className="absolute inset-y-0 right-full w-[28%]"
              style={{ background: `linear-gradient(to left, ${LIGHT} / 0.45), transparent)` }}
            />
            <span
              className="absolute inset-y-0 left-full w-[28%]"
              style={{ background: `linear-gradient(to right, ${LIGHT} / 0.45), transparent)` }}
            />
          </motion.div>
        </motion.div>

        {/* The doorway outlined in light: the lintel draws out from the centre, then the jambs fall. */}
        <motion.span
          aria-hidden
          className="absolute inset-x-0 top-0 h-px origin-center bg-white"
          style={{ boxShadow: `0 0 12px 2px ${LIGHT} / 0.9)` }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.9, ease: EASE }}
        />
        {(["left-0", "right-0"] as const).map((side) => (
          <motion.span
            key={side}
            aria-hidden
            className={`absolute inset-y-0 ${side} w-px origin-top bg-white`}
            style={{ boxShadow: `0 0 12px 2px ${LIGHT} / 0.9)` }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 1.3, delay: 0.35, ease: EASE }}
          />
        ))}

        {/* The words, on the upper half of the door. */}
        <div className="absolute inset-x-0 top-[7%] flex flex-col items-center px-[7%] text-center text-paper [container-type:inline-size]">
          <motion.p
            className="text-balance text-[clamp(8px,3.6cqw,11px)] font-medium uppercase leading-snug tracking-[min(0.24em,0.8cqw)] text-paper/75"
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1.2, delay: 0.55, ease: EASE }}
          >
            {home.door_eyebrow}
          </motion.p>
          <h2 className="mt-[3.5cqw] text-balance font-serif text-[clamp(17px,11.5cqw,48px)] leading-[1.04]">
            {words.map((word, i) => (
              <Fragment key={i}>
                <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
                  <motion.span
                    className="inline-block"
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: 1.1, delay: 0.7 + i * 0.07, ease: EASE }}
                  >
                    {word}
                  </motion.span>
                </span>{" "}
              </Fragment>
            ))}
          </h2>
          <motion.div
            className="pointer-events-auto relative mt-[6cqw]"
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, delay: 1.1, ease: EASE }}
          >
            {/* A ring of light keeps breathing out from the button. */}
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-0 border border-paper/80"
              animate={{ scale: [1, 1.16], opacity: [0.8, 0] }}
              transition={{ duration: 2.2, delay: 2, repeat: Infinity, ease: "easeOut" }}
            />
            <button
              type="button"
              onClick={onEnter}
              className="btn btn-light group whitespace-nowrap px-[clamp(14px,6cqw,30px)] py-[clamp(10px,3.4cqw,15px)] text-[clamp(9px,3.2cqw,11px)] tracking-[0.24em]"
            >
              <span>{home.door_cta}</span>
              <motion.span
                aria-hidden
                className="inline-block"
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.6, delay: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                →
              </motion.span>
            </button>
          </motion.div>
          <motion.p
            className="mt-[4cqw] hidden items-center gap-2 text-[clamp(9px,3cqw,11px)] text-paper/70 pointer-fine:flex"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.6, ease: EASE }}
          >
            or press
            <kbd className="rounded-[3px] border border-paper/40 px-1.5 py-0.5 font-sans text-[0.95em] tracking-[0.12em] text-paper">
              Enter ↵
            </kbd>
          </motion.p>
        </div>
      </div>
    </motion.div>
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

/** Where the counter reads the full reel: just as it starts to fade at the door. */
const REEL_END = ARRIVED - 0.02;

/** A reel counter in the corner: twenty seconds to the door, and you hold the projector. */
function Timecode({ progress }: { progress: MotionValue<number> }) {
  const code = useTransform(progress, (p) => {
    const frames = Math.round(Math.min(1, Math.max(0, p / REEL_END)) * REEL_SECONDS * 24);
    const s = Math.floor(frames / 24);
    const f = frames % 24;
    return `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
  });
  const rail = useTransform(progress, [0, REEL_END], [0, 1]);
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
