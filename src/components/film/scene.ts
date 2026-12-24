import * as THREE from "three";
import { Font, type FontData } from "three/addons/loaders/FontLoader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GREET, type Span } from "./greeting";
import signFont from "./sign-font.json";

/*
 * "The Approach": a small real-time film. A figure in the Stone Quiet look walks
 * a stone causeway across a reflecting pool towards a modernist house.
 *
 * Everything is a pure function of two numbers:
 *   progress  0 → 1, the scroll position through the film
 *   entry     0 → 1, the door opening and the camera passing through it
 * so scrolling up plays the film backwards, and stopping holds the frame.
 * The walk is driven by the distance walked, not by time, so the feet stay
 * planted at any scroll speed in either direction.
 */

export type FilmOptions = { quality: "high" | "low" };

/** A box on the screen, in fractions of the canvas (0 → 1 from the top left). */
export type ScreenBox = { left: number; top: number; width: number; height: number };

export type Film = {
  /**
   * Draws one frame. `time` (seconds) only feeds the faint handheld breath; `greet` is how many
   * seconds into the figure's opening greeting we are (0 before it starts; see ./greeting).
   */
  frame: (progress: number, entry: number, time: number, greet: number) => void;
  /** Where the doorway sits on the screen in the frame last drawn, so titles can be laid on it. */
  door: () => ScreenBox;
  /** Just above the figure's head on the screen, in the frame last drawn: where it speaks. */
  head: () => { x: number; y: number };
  /** The frame as it stands, copied onto a plain canvas that outlives the renderer. */
  snapshot: () => HTMLCanvasElement;
  resize: (width: number, height: number) => void;
  dispose: () => void;
};

/* ───────────────────────────── maths ───────────────────────────── */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smootherstep between edges a and b. */
const ease = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/* ──────────────────────────── the plan ──────────────────────────── */

// A short causeway, so the walk to the door is brisk: about eighteen metres.
const DOOR_Z = -22; // the front face of the house
const STOP_Z = DOOR_Z + 3.4; // where the figure comes to rest, at the foot of the entrance steps
const ENTER_WALK = 7; // how far the figure walks on, through the door, once the reader enters
const DOOR_OPEN = 1.5; // how far the door swings in on its hinges, in radians (about 86°)
const LATCH = 0.05; // the first small give of the door as the latch releases, in radians
const STRIDE = 1.56; // one full gait cycle (two steps) at full pace, in metres
const WALK_FROM = 0.07;
const PLINTH_Z = DOOR_Z + 2; // the front edge of the plinth the house stands on
const PLINTH_H = 0.45;
// The name on the roof. sign-font.json holds only these glyphs: regenerate it to change the words.
const SIGN_TEXT = "Ethio Classic";
const SIGN_X = 3; // centre of the sign along the roof, framed for the opening shot
const SIGN_X_PORTRAIT = 0.9;
const WALK_TO = 0.8;

/** Pace through the film: 0 standing, 1 full walking pace. */
const pace = (p: number) => ease(WALK_FROM, WALK_FROM + 0.08, p) * (1 - ease(WALK_TO - 0.1, WALK_TO, p));

/**
 * Distance and gait phase are integrated once over progress, so any scroll
 * position maps straight to a pose without accumulating state.
 */
const SAMPLES = 2400;
const distTable = new Float32Array(SAMPLES + 1);
const phaseTable = new Float32Array(SAMPLES + 1);
{
  let d = 0;
  for (let i = 1; i <= SAMPLES; i++) {
    const p = i / SAMPLES;
    d += pace(p);
    distTable[i] = d;
  }
  const total = d;
  let phase = 0;
  for (let i = 1; i <= SAMPLES; i++) {
    distTable[i] = (distTable[i] / total) * -STOP_Z;
    const dd = distTable[i] - distTable[i - 1];
    // Short steps while setting off and settling, full strides at pace.
    const w = pace(i / SAMPLES);
    phase += (dd / (STRIDE * (0.42 + 0.58 * w))) * Math.PI * 2;
    phaseTable[i] = phase;
  }
}
const sample = (table: Float32Array, p: number) => {
  const f = clamp01(p) * SAMPLES;
  const i = Math.floor(f);
  if (i >= SAMPLES) return table[SAMPLES];
  return lerp(table[i], table[i + 1], f - i);
};

/* ──────────────────────────── textures ──────────────────────────── */

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, color = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Deterministic noise so every visit sees the same stone. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function speckle(g: CanvasRenderingContext2D, s: number, base: number, spread: number, seed: number) {
  const img = g.createImageData(s, s);
  const r = rng(seed);
  for (let i = 0; i < s * s; i++) {
    const v = base + (r() - 0.5) * spread + (r() < 0.02 ? -spread : 0);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

function concreteTexture() {
  return canvasTexture(512, (g, s) => {
    speckle(g, s, 200, 22, 7);
    // Board-formed lines and tie holes.
    g.fillStyle = "rgba(0,0,0,0.07)";
    for (let y = 0; y < s; y += s / 8) g.fillRect(0, y, s, 2);
    g.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = s / 16; y < s; y += s / 4) for (let x = s / 8; x < s; x += s / 4) g.fillRect(x, y, 4, 4);
    // Soft weathering.
    const r = rng(3);
    for (let i = 0; i < 40; i++) {
      const cx = r() * s;
      const cy = r() * s;
      const grd = g.createRadialGradient(cx, cy, 0, cx, cy, 30 + r() * 90);
      grd.addColorStop(0, `rgba(0,0,0,${0.03 + r() * 0.03})`);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
    }
  });
}

function stoneTexture() {
  return canvasTexture(256, (g, s) => speckle(g, s, 214, 18, 11));
}

function gravelTexture() {
  return canvasTexture(512, (g, s) => {
    speckle(g, s, 176, 60, 19);
  });
}

function knitBump() {
  return canvasTexture(
    256,
    (g, s) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, s, s);
      // Cable braids between purl channels.
      const cols = 8;
      const w = s / cols;
      for (let c = 0; c < cols; c++) {
        const x0 = c * w;
        g.fillStyle = "#303030";
        g.fillRect(x0, 0, w * 0.16, s);
        for (let y = 0; y < s; y += 4) {
          const a = Math.sin((y / s) * Math.PI * 8 + c);
          g.fillStyle = `rgb(${150 + a * 70},${150 + a * 70},${150 + a * 70})`;
          g.fillRect(x0 + w * 0.22, y, w * 0.34, 3);
          g.fillStyle = `rgb(${150 - a * 70},${150 - a * 70},${150 - a * 70})`;
          g.fillRect(x0 + w * 0.56, y, w * 0.34, 3);
        }
      }
    },
    false,
  );
}

function woodTexture() {
  return canvasTexture(512, (g, s) => {
    g.fillStyle = "#1c1b1a";
    g.fillRect(0, 0, s, s);
    const r = rng(5);
    for (let i = 0; i < 260; i++) {
      const x = r() * s;
      g.strokeStyle = `rgba(255,255,255,${0.012 + r() * 0.03})`;
      g.lineWidth = 0.5 + r() * 1.5;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - 0.5) * 8, s * 0.33, x + (r() - 0.5) * 8, s * 0.66, x + (r() - 0.5) * 6, s);
      g.stroke();
    }
    // Vertical reveal grooves.
    g.fillStyle = "rgba(0,0,0,0.55)";
    for (let x = s / 6; x < s; x += s / 6) g.fillRect(x, 0, 2, s);
  });
}

function skyTexture() {
  const t = canvasTexture(
    16,
    (g) => {
      const grd = g.createLinearGradient(0, 0, 0, 16);
      grd.addColorStop(0, "#c9c9c6");
      grd.addColorStop(0.55, "#e6e6e3");
      grd.addColorStop(1, "#efefec");
      g.fillStyle = grd;
      g.fillRect(0, 0, 16, 16);
    },
    true,
  );
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/* ──────────────────────────── the figure ──────────────────────────── */

/** A tapered, round-ended limb hanging from its joint (local origin at the top). */
function limb(len: number, r0: number, r1: number, mat: THREE.Material, squash = 1) {
  const pts: THREE.Vector2[] = [];
  const n = 14;
  pts.push(new THREE.Vector2(0, -len - r1 * 0.35));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = lerp(r1, r0, t) * (1 - 0.06 * Math.sin(t * Math.PI));
    pts.push(new THREE.Vector2(r, -len + t * len));
  }
  pts.push(new THREE.Vector2(r0 * 0.75, r0 * 0.25));
  pts.push(new THREE.Vector2(0, r0 * 0.4));
  const geo = new THREE.LatheGeometry(pts, 24);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.z = squash;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function ellipsoid(rx: number, ry: number, rz: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  m.scale.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

type Rig = {
  root: THREE.Group;
  pelvis: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  hip: [THREE.Group, THREE.Group];
  knee: [THREE.Group, THREE.Group];
  ankle: [THREE.Group, THREE.Group];
  shoulder: [THREE.Group, THREE.Group];
  elbow: [THREE.Group, THREE.Group];
};

const HIP_H = 0.97;
const THIGH = 0.46;
const SHIN = 0.44;

function buildFigure(knit: THREE.Texture): Rig {
  const sweater = new THREE.MeshStandardMaterial({
    color: "#8a7f74", // taupe cable
    roughness: 0.95,
    bumpMap: knit,
    bumpScale: 1.4,
  });
  knit.repeat.set(3, 2);
  const rib = new THREE.MeshStandardMaterial({ color: "#81766b", roughness: 1 });
  const wool = new THREE.MeshStandardMaterial({ color: "#17171a", roughness: 0.82 }); // black trouser
  const skin = new THREE.MeshStandardMaterial({ color: "#b49686", roughness: 0.62 });
  const hair = new THREE.MeshStandardMaterial({ color: "#211a15", roughness: 0.75 });
  const leather = new THREE.MeshStandardMaterial({ color: "#2b1d16", roughness: 0.35, metalness: 0.05 });
  const shirt = new THREE.MeshStandardMaterial({ color: "#f3f2ee", roughness: 0.7 });
  const gold = new THREE.MeshStandardMaterial({ color: "#c9a45a", roughness: 0.25, metalness: 1 });

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.y = HIP_H + 0.04;
  root.add(pelvis);

  // Hips and seat, in trouser wool.
  const hips = ellipsoid(0.148, 0.12, 0.092, wool);
  hips.position.y = -0.02;
  pelvis.add(hips);

  const hip: Rig["hip"] = [new THREE.Group(), new THREE.Group()];
  const knee: Rig["knee"] = [new THREE.Group(), new THREE.Group()];
  const ankle: Rig["ankle"] = [new THREE.Group(), new THREE.Group()];
  [-1, 1].forEach((side, i) => {
    const h = hip[i];
    h.position.set(side * 0.09, -0.04, 0);
    pelvis.add(h);
    h.add(limb(THIGH, 0.088, 0.064, wool, 0.95));
    const k = knee[i];
    k.position.y = -THIGH;
    h.add(k);
    k.add(limb(SHIN, 0.062, 0.05, wool, 0.95));
    const a = ankle[i];
    a.position.y = -SHIN;
    k.add(a);
    const shoe = ellipsoid(0.052, 0.04, 0.135, leather);
    shoe.position.set(0, -0.045, -0.05);
    a.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.27), leather);
    sole.position.set(0, -0.078, -0.05);
    sole.castShadow = true;
    a.add(sole);
  });

  // Torso: a lathe from waist to the base of the neck, flattened front to back.
  const chest = new THREE.Group();
  chest.position.y = 0.06;
  pelvis.add(chest);
  const profile = [
    [0.0, -0.16],
    [0.162, -0.15],
    [0.16, -0.1],
    [0.158, -0.04],
    [0.152, 0.06],
    [0.162, 0.18],
    [0.182, 0.3],
    [0.192, 0.38],
    [0.18, 0.44],
    [0.13, 0.5],
    [0.07, 0.53],
    [0.0, 0.54],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), sweater);
  torso.scale.set(1.08, 1, 0.66);
  torso.castShadow = torso.receiveShadow = true;
  chest.add(torso);
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.155, 0.07, 36, 1, true), rib);
  hem.scale.set(1.08, 1, 0.68);
  hem.position.y = -0.12;
  hem.castShadow = true;
  chest.add(hem);

  // Neck, mock collar and the white shirt collar above it.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.13, 20), skin);
  neck.position.y = 0.58;
  neck.castShadow = true;
  chest.add(neck);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.078, 0.075, 28), rib);
  collar.position.y = 0.55;
  collar.castShadow = true;
  chest.add(collar);
  const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.03, 28), shirt);
  shirtCollar.position.y = 0.6;
  chest.add(shirtCollar);

  const head = new THREE.Group();
  head.position.y = 0.66;
  chest.add(head);
  const skull = ellipsoid(0.094, 0.118, 0.108, skin);
  skull.position.set(0, 0.07, -0.008);
  head.add(skull);
  const jaw = ellipsoid(0.078, 0.07, 0.085, skin);
  jaw.position.set(0, 0.015, -0.025);
  head.add(jaw);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, 1.42), hair);
  hairCap.scale.set(0.099, 0.118, 0.112);
  hairCap.position.set(0, 0.094, -0.004);
  hairCap.rotation.x = 0.62;
  hairCap.castShadow = true;
  head.add(hairCap);
  [-1, 1].forEach((side) => {
    const ear = ellipsoid(0.014, 0.028, 0.02, skin);
    ear.position.set(side * 0.094, 0.06, 0.005);
    head.add(ear);
  });

  const shoulder: Rig["shoulder"] = [new THREE.Group(), new THREE.Group()];
  const elbow: Rig["elbow"] = [new THREE.Group(), new THREE.Group()];
  [-1, 1].forEach((side, i) => {
    const s = shoulder[i];
    s.position.set(side * 0.186, 0.43, 0);
    chest.add(s);
    s.add(limb(0.3, 0.06, 0.048, sweater));
    const e = elbow[i];
    e.position.y = -0.3;
    s.add(e);
    e.add(limb(0.25, 0.048, 0.038, sweater));
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.037, 0.05, 20), rib);
    cuff.position.y = -0.24;
    e.add(cuff);
    const hand = ellipsoid(0.026, 0.085, 0.044, skin);
    hand.position.set(0, -0.33, 0);
    e.add(hand);
    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 24), gold);
      watch.rotation.x = Math.PI / 2;
      watch.position.y = -0.272;
      e.add(watch);
    }
  });

  return { root, pelvis, chest, head, hip, knee, ankle, shoulder, elbow };
}

/** Poses the rig. `phase` is the gait phase, `w` how much of a walk to show. */
function pose(rig: Rig, phase: number, w: number, look: number, breath: number) {
  const A = 0.42 * w;
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  for (let i = 0; i < 2; i++) {
    // Left leg leads on positive sine, right leg half a cycle behind.
    const sl = i === 0 ? s : -s;
    const cl = i === 0 ? c : -c;
    const thigh = A * sl;
    // Knee folds while the leg swings forward, nearly straight in stance.
    const swing = Math.max(0, cl);
    const kneeBend = w * (0.05 + 1.05 * swing * swing) + (1 - w) * (i === 0 ? 0.1 : 0.02);
    rig.hip[i].rotation.x = thigh;
    rig.knee[i].rotation.x = -kneeBend;
    // Keep the foot level, then peel it off the ground at toe-off.
    const toeOff = w * Math.max(0, -sl) * Math.max(0, cl) * 1.6;
    rig.ankle[i].rotation.x = -(thigh - kneeBend) * 0.85 - toeOff * 0.6;
    rig.hip[i].rotation.z = (i === 0 ? -1 : 1) * (0.012 + (1 - w) * 0.02);

    // Arms swing against the legs, the elbow softening on the back swing.
    rig.shoulder[i].rotation.x = -0.34 * w * sl + 0.02;
    rig.shoulder[i].rotation.z = (i === 0 ? -1 : 1) * 0.045;
    rig.elbow[i].rotation.x = 0.18 + w * 0.2 * Math.max(0, -sl) + (1 - w) * 0.05;
    rig.elbow[i].rotation.z = 0;
  }

  // The body rises over the planted leg twice a cycle and the hips turn with the lead leg.
  const legDrop = HIP_H * (1 - Math.cos(A * Math.abs(s)));
  rig.pelvis.position.y = HIP_H + 0.04 - legDrop * 0.9 + w * 0.012 * Math.cos(phase * 2);
  rig.pelvis.rotation.y = 0.07 * w * s;
  rig.pelvis.rotation.z = 0.025 * w * Math.cos(phase * 2) + (1 - w) * -0.03;
  rig.chest.rotation.y = -0.11 * w * s;
  rig.chest.rotation.x = -0.035 * w + breath * 0.006;
  rig.chest.rotation.z = -rig.pelvis.rotation.z * 0.8;
  rig.head.rotation.y = -rig.chest.rotation.y * 0.6 - rig.pelvis.rotation.y * 0.6;
  rig.head.rotation.x = 0.04 * w - look * 0.16;
  rig.head.rotation.z = 0;
}

/** Rises over the first `rise` seconds of a span and falls over its last, 0 outside it. */
const within = ([a, b]: Span, t: number, rise: number) => ease(a, a + rise, t) * (1 - ease(b - rise, b, t));

/**
 * The greeting's gestures, laid over the standing pose: `t` seconds into it, `k` how much of it to
 * show. The right hand (the watch is on the left) goes up and waves, then is held out to the
 * reader and curls them on.
 */
function gesture(rig: Rig, t: number, k: number) {
  const wave = within(GREET.wave, t, 0.45) * k;
  const beckon = within(GREET.beckon, t, 0.4) * k;
  if (!wave && !beckon) return;
  const shoulder = rig.shoulder[1];
  const elbow = rig.elbow[1];
  // Waving: the upper arm raised out to the side, the forearm upright, swaying from the elbow.
  const RAISE = 1.95;
  const sway = Math.sin((t - GREET.wave[0]) * Math.PI * 2 * 1.7) * 0.38;
  // Beckoning: the arm held out towards the reader, the forearm curling up and back, twice over.
  const curl = 0.5 - 0.5 * Math.cos((t - GREET.beckon[0] - 0.3) * Math.PI * 2 * 1.8);
  shoulder.rotation.x = lerp(lerp(shoulder.rotation.x, 0.3, wave), 0.95, beckon);
  shoulder.rotation.z = lerp(lerp(shoulder.rotation.z, RAISE, wave), 0.3, beckon);
  elbow.rotation.x = lerp(lerp(elbow.rotation.x, 0.1, wave), 0.45 + 0.95 * curl, beckon);
  elbow.rotation.z = lerp(0, Math.PI - RAISE + sway, wave);
  // A friendly tilt of the head while waving, a small nod with each curl.
  rig.head.rotation.z = 0.1 * wave;
  rig.head.rotation.x += 0.08 * curl * beckon;
  rig.chest.rotation.x -= 0.03 * curl * beckon;
}

/* ──────────────────────────── the world ──────────────────────────── */

type Lit = { mat: THREE.MeshStandardMaterial; peak: number };

function box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function emissive(color = "#ffffff") {
  return new THREE.MeshStandardMaterial({ color: "#111111", emissive: color, emissiveIntensity: 0, roughness: 1 });
}

/* ──────────────────────────── camera path ──────────────────────────── */

type Shot = { pos: THREE.Vector3; at: THREE.Vector3 };

/* ──────────────────────────── create ──────────────────────────── */

/** Hands the main thread back to the browser for a moment, so the page keeps animating. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Builds the set. It is asynchronous so the page stays responsive meanwhile:
 * shaders compile in the background (KHR_parallel_shader_compile) instead of
 * stalling the first frame, which on integrated graphics took around a second.
 */
export async function createFilm(canvas: HTMLCanvasElement, { quality }: FilmOptions): Promise<Film> {
  const high = quality === "high";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color("#e3e3e0");
  // The haze starts close enough to soften the house, a short walk away, as much as the far trees.
  scene.fog = new THREE.Fog(fogColor, 16, 104);
  const sky = skyTexture();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 260);

  /* Light: a low afternoon sun raking across the causeway, soft sky fill. */
  const hemi = new THREE.HemisphereLight("#f2f2f0", "#6d6d6a", 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fffdf8", 3.4);
  const sunDir = new THREE.Vector3(-0.5, 0.36, -0.62).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(high ? 4096 : 2048, high ? 4096 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -26;
  sc.right = 26;
  sc.top = 26;
  sc.bottom = -26;
  sc.near = 1;
  sc.far = 120;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  /* Materials. */
  const concreteMap = concreteTexture();
  concreteMap.repeat.set(2, 1);
  const concrete = new THREE.MeshStandardMaterial({ color: "#d4d4d0", map: concreteMap, roughness: 0.92 });
  const concreteDark = new THREE.MeshStandardMaterial({ color: "#9b9b97", map: concreteMap, roughness: 0.95 });
  const stoneMap = stoneTexture();
  const stone = new THREE.MeshStandardMaterial({ color: "#e2e1dc", map: stoneMap, roughness: 0.85 });
  const gravelMap = gravelTexture();
  gravelMap.repeat.set(40, 40);
  const gravel = new THREE.MeshStandardMaterial({ color: "#cfcfcb", map: gravelMap, roughness: 1 });
  const steel = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.4, metalness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({
    color: "#1b1d1f",
    roughness: 0.04,
    metalness: 0.9,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const hedge = new THREE.MeshStandardMaterial({ color: "#2a2b29", roughness: 1 });
  const woodMap = woodTexture();
  const wood = new THREE.MeshStandardMaterial({ color: "#ffffff", map: woodMap, roughness: 0.55 });

  const lit: Lit[] = [];
  const glow = (peak: number) => {
    const m = emissive();
    lit.push({ mat: m, peak });
    return m;
  };

  /* Ground and pool. */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), gravel);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  // Cut-out for the pool: four ground strips around it instead of one plane.
  scene.add(ground);
  ground.position.y = -0.001;

  const POOL = { x0: -11, x1: 11, z0: PLINTH_Z, z1: 4 };
  const poolW = POOL.x1 - POOL.x0;
  const poolD = POOL.z1 - POOL.z0;
  const poolCZ = (POOL.z0 + POOL.z1) / 2;
  // The basin sits a hand below the ground; the ground plane is hidden over it by the water.
  let water: THREE.Mesh;
  if (high) {
    const reflector = new Reflector(new THREE.PlaneGeometry(poolW, poolD), {
      color: 0x6c6c6a,
      textureWidth: 1024,
      textureHeight: 1024,
      clipBias: 0.003,
    });
    water = reflector;
  } else {
    water = new THREE.Mesh(
      new THREE.PlaneGeometry(poolW, poolD),
      new THREE.MeshStandardMaterial({ color: "#6a6b6c", roughness: 0.12, metalness: 0.85 }),
    );
  }
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.012, poolCZ);
  scene.add(water);
  // Coping around the pool.
  const cope = 0.5;
  scene.add(box(poolW + cope * 2, 0.06, cope, stone, 0, 0.03, POOL.z1 + cope / 2));
  scene.add(box(cope, 0.06, poolD, stone, POOL.x0 - cope / 2, 0.03, poolCZ));
  scene.add(box(cope, 0.06, poolD, stone, POOL.x1 + cope / 2, 0.03, poolCZ));

  /* The causeway: stepping slabs floating just over the water. */
  for (let z = 6; z > PLINTH_Z + 0.4; z -= 1.0) {
    const slab = box(2.6, 0.12, 0.92, stone, 0, 0.06, z);
    slab.castShadow = false;
    scene.add(slab);
  }

  /* Lanterns along the causeway that wake as the figure nears them. */
  const lanterns: { z: number; mat: THREE.MeshStandardMaterial; light?: THREE.PointLight }[] = [];
  for (let z = -3; z > DOOR_Z + 3; z -= 5) {
    for (const x of [-1.55, 1.55]) {
      const post = box(0.09, 0.36, 0.09, steel, x, 0.18, z);
      scene.add(post);
      const mat = emissive("#fff6e8");
      const cap = box(0.08, 0.06, 0.08, mat, x, 0.39, z, false);
      scene.add(cap);
      lanterns.push({ z, mat });
    }
  }

  /* Dark hedges and a grove of columnar trees give the pool its edges and the shot its depth. */
  scene.add(box(0.9, 1.1, poolD + 6, hedge, POOL.x0 - 2.4, 0.55, poolCZ - 2));
  scene.add(box(0.9, 1.1, poolD + 6, hedge, POOL.x1 + 2.4, 0.55, poolCZ - 2));
  const tree = new THREE.MeshStandardMaterial({ color: "#232422", roughness: 1 });
  const treeGeo = new THREE.CapsuleGeometry(0.75, 5.2, 6, 14);
  const r = rng(29);
  // Placed by how far in front of the house's door they stand (negative: beside and behind it).
  const trees = [
    [-16, 3.6],
    [-17.5, 6.9],
    [-15.5, 10.7],
    [-18, 15.1],
    [16.5, 4.4],
    [18.5, 8.8],
    [16, 13.2],
    [19, 18.3],
    [-22, -5],
    [24, -9],
    [-26, 20.8],
    [27, 23.3],
  ].map(([x, ahead]): [number, number] => [x, DOOR_Z + ahead]);
  for (const [x, z] of trees) {
    const t = new THREE.Mesh(treeGeo, tree);
    const s = 0.8 + r() * 0.5;
    t.scale.set(s, s * (0.9 + r() * 0.35), s);
    t.position.set(x, 3.2 * t.scale.y, z);
    t.castShadow = true;
    scene.add(t);
  }

  // A far tree line holds the horizon in the haze.
  for (let i = 0; i < 46; i++) {
    const x = -120 + i * 5.3 + (r() - 0.5) * 3;
    if (Math.abs(x) < 20) continue;
    const t = new THREE.Mesh(treeGeo, tree);
    const sc = 0.9 + r() * 0.9;
    t.scale.set(sc, sc * (0.8 + r() * 0.6), sc);
    t.position.set(x, 3.2 * t.scale.y, -62 - r() * 26);
    scene.add(t);
  }

  /* The house. */
  const house = new THREE.Group();
  scene.add(house);
  // Plinth and entrance terrace.
  house.add(box(36, 0.45, 18, concrete, 0, 0.225, DOOR_Z - 7));
  // Two broad steps up from the causeway to the plinth.
  house.add(box(5, 0.15, 1.1, stone, 0, 0.075, PLINTH_Z + 0.55));
  house.add(box(5, 0.3, 0.55, stone, 0, 0.15, PLINTH_Z + 0.275));

  const FLOOR = 0.45;
  const GH = 4.4; // ground floor height
  const UH = 3.4; // upper floor height
  // Ground floor: a glass pavilion between two concrete wing walls.
  const pavW = 20;
  const pavD = 12;
  const pavZ = DOOR_Z - pavD / 2;
  // Glass front with steel mullions, leaving the door bay open.
  const bay = 2.9;
  const frontPanels = [
    [-pavW / 2, -bay / 2],
    [bay / 2, pavW / 2],
  ];
  for (const [a, b] of frontPanels) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(b - a, GH), glass);
    g.position.set((a + b) / 2, FLOOR + GH / 2, DOOR_Z - 0.05);
    house.add(g);
    for (let x = a; x <= b + 0.001; x += (b - a) / 4)
      house.add(box(0.05, GH, 0.08, steel, x, FLOOR + GH / 2, DOOR_Z - 0.04));
  }
  // Interior: a pale gallery whose walls light up as the figure arrives.
  const interiorBack = glow(2.4);
  const ib = new THREE.Mesh(new THREE.PlaneGeometry(pavW - 0.4, GH), interiorBack);
  ib.position.set(0, FLOOR + GH / 2, DOOR_Z - pavD + 0.3);
  house.add(ib);
  const ceil = glow(1.8);
  const ic = new THREE.Mesh(new THREE.PlaneGeometry(pavW - 0.4, pavD - 0.6), ceil);
  ic.rotation.x = Math.PI / 2;
  ic.position.set(0, FLOOR + GH - 0.02, pavZ);
  house.add(ic);
  // Two interior partitions read as shadows through the glass, and leave the gallery's floor clear
  // as the camera follows the figure in.
  house.add(box(0.25, GH - 0.4, 4, concreteDark, -4.8, FLOOR + (GH - 0.4) / 2, pavZ - 1));
  house.add(box(0.25, GH - 0.4, 3, concreteDark, 5.2, FLOOR + (GH - 0.4) / 2, pavZ + 1.5));
  // Floor inside, bright so the doorway reads as light.
  const interiorFloor = glow(1.1);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(pavW - 0.4, pavD - 0.6), interiorFloor);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(0, FLOOR + 0.01, pavZ);
  house.add(fl);

  // Wing walls and the long garden wall reaching out to the left.
  house.add(box(0.5, GH + UH, pavD + 1, concrete, -pavW / 2 - 0.25, FLOOR + (GH + UH) / 2, pavZ));
  house.add(box(0.5, GH, pavD, concrete, pavW / 2 + 0.25, FLOOR + GH / 2, pavZ));
  house.add(box(26, 3, 0.45, concrete, -pavW / 2 - 13, FLOOR + 1.5 - 0.2, DOOR_Z - 2.5));

  // Upper floor: a long concrete volume cantilevered far to the right.
  const upW = 32;
  const upX = 5;
  const upY = FLOOR + GH + UH / 2 + 0.3;
  const upper = box(upW, UH, pavD + 1.6, concrete, upX, upY, pavZ + 0.4);
  house.add(upper);
  // Its ribbon window.
  const ribbonGlass = new THREE.MeshStandardMaterial({ color: "#151617", roughness: 0.05, metalness: 0.95 });
  house.add(box(upW - 4, 1.05, 0.05, ribbonGlass, upX + 1, upY + 0.15, pavZ + 0.4 + (pavD + 1.6) / 2 + 0.01, false));
  const ribbonGlow = glow(0.35);
  house.add(box(upW - 4.2, 0.05, 0.02, ribbonGlow, upX + 1, upY + 0.66, pavZ + 0.4 + (pavD + 1.6) / 2 + 0.04, false));
  // Thin roof blade.
  house.add(box(upW + 1.6, 0.18, pavD + 3, concrete, upX, upY + UH / 2 + 0.09, pavZ + 0.4));
  // The soffit over the entrance, with a line of light along its edge.
  const soffitZ = pavZ + 0.4 + (pavD + 1.6) / 2;
  const soffitLine = glow(2.2);
  house.add(box(upW - 0.6, 0.03, 0.06, soffitLine, upX, FLOOR + GH + 0.28, soffitZ - 0.25, false));
  // Pilotis under the cantilever.
  for (const x of [14, 18]) house.add(box(0.28, GH + 0.3, 0.28, steel, x, FLOOR + (GH + 0.3) / 2, DOOR_Z + 0.2));

  /*
   * The name on the roof: "Ethio Classic" in raised letters on a slim steel rail, as a house wears
   * its name. The face is the wordmark's, Instrument Serif (SIL Open Font License 1.1), cut down to
   * these glyphs in sign-font.json. Black faces; brass returns that catch the low sun.
   */
  const SIGN_SIZE = 2.2; // the em in metres: capitals stand about 1.6 m
  const SIGN_TRACK = 0.12; // em between letters, after the wordmark's open spacing
  const signFace = new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.32, metalness: 0.55 });
  const signEdge = new THREE.MeshStandardMaterial({ color: "#b08a52", roughness: 0.3, metalness: 1 });
  const sign = new THREE.Group();
  sign.position.set(SIGN_X, upY + UH / 2 + 0.18, pavZ + 0.4 + (pavD + 3) / 2 - 0.6);
  house.add(sign);
  const font = new Font(signFont as FontData);
  const em = SIGN_SIZE / font.data.resolution;
  const letters = new THREE.Group();
  let pen = 0;
  for (const ch of SIGN_TEXT) {
    const shapes = font.generateShapes(ch, SIGN_SIZE);
    if (shapes.length) {
      const geo = new THREE.ExtrudeGeometry(shapes, {
        depth: 0.24,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      // Material groups: 0 for the faces, 1 for the returns and bevels.
      // No shadows from the sign: the low sun behind the house would throw the words, mirrored and
      // twenty metres long, across the terrace below.
      const letter = new THREE.Mesh(geo, [signFace, signEdge]);
      letter.position.x = pen;
      letters.add(letter);
    }
    pen += (font.data.glyphs[ch]?.ha ?? 0) * em + SIGN_TRACK * SIGN_SIZE;
  }
  const signW = pen - SIGN_TRACK * SIGN_SIZE;
  // The letters sit on a rail, their depth straddling it; the rail rides on posts whose height
  // resize() sets (`lift`), with feet braced back across the roof.
  const signTop = new THREE.Group();
  letters.position.set(-signW / 2, 0, -0.13);
  signTop.add(letters, box(signW + 0.4, 0.07, 0.1, steel, 0, -0.035, 0, false));
  const signPosts = new THREE.Group();
  sign.add(signTop, signPosts);
  const posts = Math.round(signW / 1.8);
  for (let i = 0; i <= posts; i++) {
    const x = -signW / 2 - 0.1 + ((signW + 0.2) * i) / posts;
    signPosts.add(box(0.06, 1, 0.06, steel, x, 0.5, 0, false));
    sign.add(box(0.05, 0.04, 0.7, steel, x, 0.02, -0.3, false));
  }
  const lift = (height: number) => {
    signTop.position.y = height;
    signPosts.scale.y = height - 0.07;
  };
  lift(0.4);

  /*
   * The door: a tall black-oak leaf hung on the left jamb. It opens inwards, as a front door
   * does, swinging away from the reader to show the lit gallery behind it.
   */
  const DOOR_W = 2.3;
  const DOOR_H = GH - 0.2;
  const doorFrame = new THREE.Group();
  doorFrame.position.set(0, FLOOR, DOOR_Z);
  house.add(doorFrame);
  doorFrame.add(box(bay, 0.2, 0.3, steel, 0, GH - 0.1, -0.05));
  doorFrame.add(box(0.25, GH, 0.3, steel, -bay / 2 + 0.125, GH / 2, -0.05));
  doorFrame.add(box(0.25, GH, 0.3, steel, bay / 2 - 0.125, GH / 2, -0.05));
  const hinge = new THREE.Group();
  hinge.position.set(-DOOR_W / 2, 0, -0.04);
  doorFrame.add(hinge);
  woodMap.repeat.set(1, 1);
  const door = box(DOOR_W, DOOR_H, 0.09, wood, DOOR_W / 2, DOOR_H / 2, 0);
  hinge.add(door);
  // A long steel pull on the outside, by the leading edge.
  const pull = box(0.035, 1.3, 0.05, steel, DOOR_W - 0.24, 1.05, 0.07);
  hinge.add(pull);
  // Light leaking under the closed door, and through the gap on its latch side.
  const doorSeam = glow(1.6);
  doorFrame.add(box(DOOR_W, 0.02, 0.02, doorSeam, 0, 0.01, 0.03, false));
  doorFrame.add(box(0.02, DOOR_H, 0.02, doorSeam, bay / 2 - 0.26, DOOR_H / 2, -0.14, false));
  // Light that spills out onto the terrace and the figure as the door opens.
  const spill = new THREE.SpotLight("#fffaf2", 0, 30, 0.75, 0.6, 1.2);
  spill.position.set(0, FLOOR + 2.6, DOOR_Z - 1.2);
  spill.target.position.set(0, 0, DOOR_Z + 8);
  scene.add(spill, spill.target);

  // Compile the set's shaders off the main thread before the reflection capture uses them.
  await breathe();
  await renderer.compileAsync(scene, camera);

  /* Environment for reflections, captured once from the finished set. */
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.background = fogColor;
  // The sun is still during the capture: draw its shadow once, not once per cube face.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const env = pmrem.fromScene(scene, 0.03, 0.1, 200, { position: new THREE.Vector3(0, 1.6, -8) });
  renderer.shadowMap.autoUpdate = true;
  scene.environment = env.texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();
  scene.background = sky;
  await breathe();

  /* The figure, added after the capture so it is not baked into the reflections. */
  const rig = buildFigure(knitBump());
  scene.add(rig.root);
  rig.root.rotation.y = 0; // faces -z, towards the house

  /* Camera keyframes. Shots are relative to the figure unless noted. */
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tmp = { pos: new THREE.Vector3(), at: new THREE.Vector3() };
  let aspect = 1;

  const shotAt = (p: number, mz: number, out: Shot) => {
    const portrait = aspect < 0.9;
    const k = portrait ? 0.45 : 1; // pull lateral offsets in on narrow screens
    const back = portrait ? 1.35 : 1;

    // Establishing: low and wide, the figure off to one side, the house far behind.
    const s0p = v(-2.9 * k, 1.12, 5.6 * back + 0.5 * (1 - ease(0, WALK_FROM, p)));
    // Aimed a touch up, so the house a short walk away stands whole, with its name on the roof (on
    // a phone a little more, to keep the name clear of the buttons in the top corners).
    const s0a = v(1.1 * k, portrait ? 3.2 : 2.65, DOOR_Z + 4);
    // Following from behind and to the left.
    const s1p = v(-1.4 * k, 1.45, mz + 5.4 * back);
    const s1a = v(0.4 * k, 1.6, mz - 14);
    // Closing in over the right shoulder.
    const s2p = v(0.85 * k, 1.66, mz + 3.4 * back);
    const s2a = v(-0.3 * k, 1.7, mz - 14);
    // Arrival: pull back to show the whole entrance, the figure small before the door...
    const s3p = v(0.9 * k, 1.5, mz + 9.5 * back);
    const s3a = v(-0.15, 2.5, DOOR_Z);
    // ...then drift slowly in towards it while the reader decides.
    const s4p = v(0.7 * k, 1.56, mz + 7.2 * back);

    const t1 = ease(0.05, 0.3, p);
    const t2 = ease(0.3, 0.56, p);
    const t3 = ease(0.58, 0.84, p);
    const t4 = ease(0.84, 1, p);
    out.pos.copy(s0p).lerp(s1p, t1).lerp(s2p, t2).lerp(s3p, t3).lerp(s4p, t4);
    out.at.copy(s0a).lerp(s1a, t1).lerp(s2a, t2).lerp(s3a, t3);
  };

  const enterPos = new THREE.Vector3();
  const enterAt = new THREE.Vector3();
  // The steps on the spot while the figure turns, as a phase added to its stride. Built up frame
  // by frame rather than read off the greeting's clock, so it holds still once the greeting gives
  // way and the stride runs on unbroken, even when the figure is already walking by then.
  let stepPhase = 0;
  let lastGreet = 0;

  const frame = (p: number, entry: number, time: number, greet: number) => {
    // Where the figure is and how it is moving.
    const dist = sample(distTable, p);
    // Entering, the figure waits for the door to start opening, then walks up the steps and in.
    const on = ease(0.2, 0.97, entry) * ENTER_WALK;
    const rest = -dist; // where the figure stands on the causeway
    const mz = rest - on;
    shotAt(p, rest, tmp);

    // The greeting gives way the moment the reader scrolls: the figure turns back to the house.
    const k = greet > 0 && greet < GREET.end ? 1 - ease(0.004, 0.05, p) : 0;
    // Round to face the camera (not quite square on, so the raised arm reads), and back again.
    const face = 0.9 * Math.atan2(-tmp.pos.x, -(tmp.pos.z - mz));
    const round = k && ease(GREET.turn[0], GREET.turn[1], greet) * (1 - ease(GREET.back[0], GREET.back[1], greet));
    rig.root.rotation.y = face * round * k;
    // A few small steps on the spot while it turns.
    const stepping = k && 0.22 * k * (within(GREET.turn, greet, 0.15) + within(GREET.back, greet, 0.15));

    if (greet <= 0) stepPhase = 0;
    else stepPhase += Math.min(0.1, Math.max(0, greet - lastGreet)) * Math.PI * 3.2 * k;
    lastGreet = greet;
    const phase = sample(phaseTable, p) + (on / STRIDE) * Math.PI * 2 + stepPhase;
    const w = Math.max(pace(p), ease(0.15, 0.34, entry) * (1 - ease(0.88, 1, entry)), stepping);
    rig.root.position.z = mz;
    rig.root.position.y = PLINTH_H * ease(PLINTH_Z + 1.25, PLINTH_Z - 0.1, mz);
    const look = ease(0.78, 0.9, p);
    pose(rig, phase, w, look, Math.sin(time * 1.4));
    if (k) gesture(rig, greet, k);

    // Lanterns wake a few paces ahead of the figure.
    for (const l of lanterns) l.mat.emissiveIntensity = 2.4 * ease(0, 1, (l.z + 7 - mz) / 3);
    // The house comes alive on arrival: soffit first, then the interior.
    const arrive = ease(0.68, 0.9, p);
    const wake = [ease(0.68, 0.8, p), ease(0.72, 0.86, p), ease(0.76, 0.9, p)];
    // Entering, the light swells as the door opens, then settles once inside, as eyes adjust,
    // so the gallery reads as a room rather than a white glare.
    const swell = 1 + ease(0.04, 0.45, entry) * 1.2 - ease(0.55, 0.9, entry) * 1.5;
    lit.forEach((l, i) => {
      l.mat.emissiveIntensity = l.peak * (0.18 + 0.82 * wake[i % 3]) * swell;
    });

    // The door: the latch gives, then the leaf swings in on its hinges and settles against the
    // jamb, the gallery's light pouring out through the widening gap.
    const swing = ease(0.03, 0.1, entry) * LATCH + ease(0.08, 0.52, entry) * (DOOR_OPEN - LATCH);
    hinge.rotation.y = swing;
    const open = swing / DOOR_OPEN;
    spill.intensity = 120 * open + 6 * arrive;

    // Hold on the door while it opens, then follow the figure in, through the doorway.
    const push = ease(0.24, 1, entry);
    enterPos.set(0.3, 1.68 + rig.root.position.y, mz + 2.6);
    enterAt.set(0, 1.75, mz - 10);
    tmp.pos.lerp(enterPos, push);
    tmp.at.lerp(enterAt, push);

    // A faint handheld breath, quieter once the camera is moving on its own.
    const hand = 1 - push;
    tmp.pos.x += Math.sin(time * 0.37) * 0.012 * hand;
    tmp.pos.y += Math.sin(time * 0.53 + 1.3) * 0.009 * hand;
    camera.position.copy(tmp.pos);
    camera.lookAt(tmp.at);
    camera.rotateZ(Math.sin(time * 0.29) * 0.0025 * hand);
    const baseFov = aspect < 0.9 ? 48 : 34;
    // The establishing shot takes a wider lens to hold the whole house, and closes in as the walk sets off.
    const wide = (aspect < 0.9 ? 6 : 10) * (1 - ease(WALK_FROM, 0.3, p));
    camera.fov = baseFov + wide - 3 * ease(0.3, 0.56, p) + 5 * ease(0.6, 0.88, p) + 4 * push;
    camera.updateProjectionMatrix();

    // Keep the sun's shadow box centred on what the camera is looking at.
    const focusZ = lerp(mz - 4, DOOR_Z, ease(0.4, 0.9, p));
    sun.target.position.set(0, 0, focusZ);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 60);
    renderer.toneMappingExposure = 0.95 + ease(0.2, 0.5, entry) * 0.25 - ease(0.55, 0.95, entry) * 0.35;

    renderer.render(scene, camera);
  };

  // The open bay between the door frame's posts, from the step up to the lintel.
  const bayHalf = bay / 2 - 0.25;
  const bayCorners = [
    [-bayHalf, FLOOR],
    [bayHalf, FLOOR],
    [-bayHalf, FLOOR + GH - 0.2],
    [bayHalf, FLOOR + GH - 0.2],
  ];
  const projected = new THREE.Vector3();
  const doorOnScreen = (): ScreenBox => {
    let l = Infinity;
    let r = -Infinity;
    let t = Infinity;
    let b = -Infinity;
    for (const [x, y] of bayCorners) {
      projected.set(x, y, DOOR_Z).project(camera);
      const sx = (projected.x + 1) / 2;
      const sy = (1 - projected.y) / 2;
      l = Math.min(l, sx);
      r = Math.max(r, sx);
      t = Math.min(t, sy);
      b = Math.max(b, sy);
    }
    return { left: l, top: t, width: r - l, height: b - t };
  };

  const crown = new THREE.Vector3();
  const headOnScreen = () => {
    rig.head.getWorldPosition(crown);
    crown.y += 0.26;
    crown.project(camera);
    return { x: (crown.x + 1) / 2, y: (1 - crown.y) / 2 };
  };

  const resize = (width: number, height: number) => {
    aspect = width / Math.max(1, height);
    // A phone's narrow frame sees less of the roof: a smaller sign, nearer the middle of it, and
    // standing taller so its foot clears the top of the frame while the reader waits at the door.
    const portrait = aspect < 0.9;
    sign.scale.setScalar(portrait ? 0.68 : 1);
    sign.position.x = portrait ? SIGN_X_PORTRAIT : SIGN_X;
    lift(portrait ? 1.1 : 0.4);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  const dispose = () => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    [concreteMap, stoneMap, gravelMap, woodMap, sky].forEach((t) => t.dispose());
    env.dispose();
    if (water instanceof Reflector) water.dispose();
    renderer.dispose();
  };

  // The lit set (with its reflections) and the figure need their own shader variants.
  await renderer.compileAsync(scene, camera);

  // Drawn and copied in one go: the WebGL buffer is only readable in the task that rendered it.
  const snapshot = () => {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    const copy = document.createElement("canvas");
    copy.width = src.width;
    copy.height = src.height;
    copy.getContext("2d")?.drawImage(src, 0, 0);
    return copy;
  };

  return { frame, door: doorOnScreen, head: headOnScreen, snapshot, resize, dispose };
}

/** True when the browser can give us a WebGL context at all. */
export function canRenderWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
