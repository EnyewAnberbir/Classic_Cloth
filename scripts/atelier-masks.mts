// Garment masks for the three atelier looks (taupe, navy, burgundy), tuned by
// hand for each photograph: the sweater, trousers and tie on full-outfit.png.
// Writes scripts/masks/<look>/<piece>.png, which generate-colors.mts uses in
// place of its general garment finder for these looks.
//
// Run: node scripts/atelier-masks.mts   (only needed if those photographs change)
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const W = 520;
const H = 1024;
const LOOKS = ["taupe", "navy", "burgundy"] as const;
type LookId = (typeof LOOKS)[number];
type Piece = "sweater" | "trousers" | "tie";

/** Colourway of each piece in each look, as named in the catalog. */
export const WORN: Record<LookId, Record<Piece, string>> = {
  taupe: { sweater: "Taupe", trousers: "Black", tie: "Onyx Dot" },
  navy: { sweater: "Navy", trousers: "Ivory", tie: "Midnight Micro-Dot" },
  burgundy: { sweater: "Burgundy", trousers: "Charcoal", tie: "Black Pin-Dot" },
};

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const root = new URL("../public/showroom/", import.meta.url);

/* ───────────── colour helpers ───────────── */

const toLin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);

function lab(r: number, g: number, b: number): [number, number, number] {
  const R = toLin(r), G = toLin(g), B = toLin(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/* ───────────── masks ───────────── */

type Img = { px: Buffer; lab: Float32Array };

async function load(look: LookId): Promise<Img> {
  const px = await sharp(fileURLToPath(new URL(`${look}/full-outfit.png`, root))).removeAlpha().raw().toBuffer();
  const out = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) out.set(lab(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]), i * 3);
  return { px, lab: out };
}

type Test = (L: number, a: number, b: number, x: number, y: number, r: number, g: number, bl: number) => boolean;
type Box = { x0: number; x1: number; y0: number; y1: number };

function classify(img: Img, box: Box, test: Test) {
  const m = new Uint8Array(W * H);
  for (let y = box.y0; y < box.y1; y++)
    for (let x = box.x0; x < box.x1; x++) {
      const i = y * W + x;
      const [L, a, b] = [img.lab[i * 3], img.lab[i * 3 + 1], img.lab[i * 3 + 2]];
      if (test(L, a, b, x, y, img.px[i * 3], img.px[i * 3 + 1], img.px[i * 3 + 2])) m[i] = 1;
    }
  return m;
}

/** Keeps connected regions of at least `min` pixels. */
function keepLarge(m: Uint8Array, min: number) {
  const seen = new Uint8Array(W * H);
  const out = new Uint8Array(W * H);
  const stack: number[] = [];
  for (let s = 0; s < W * H; s++) {
    if (!m[s] || seen[s]) continue;
    const comp: number[] = [];
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      comp.push(i);
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (m[n] && !seen[n]) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    if (comp.length >= min) for (const i of comp) out[i] = 1;
  }
  return out;
}

/** Fills holes smaller than `max` pixels (cable shadows, specks). */
function fillHoles(m: Uint8Array, max: number) {
  const inv = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) inv[i] = m[i] ? 0 : 1;
  const big = keepLarge(inv, max);
  const out = new Uint8Array(m);
  for (let i = 0; i < W * H; i++) if (inv[i] && !big[i]) out[i] = 1;
  return out;
}

function minus(m: Uint8Array, cut: Uint8Array) {
  const out = new Uint8Array(m);
  for (let i = 0; i < W * H; i++) if (cut[i]) out[i] = 0;
  return out;
}

/**
 * The anti-aliased rim where a dark garment meets the pale backdrop or shirt.
 * Each rim pixel is part garment, part background; `t` is the garment share,
 * so the overlay can swap the garment's share for the new colour and keep the
 * edge smooth instead of leaving a dark outline.
 */
type Rim = { i: number; t: number; bg: [number, number, number] }[];

function rim(img: Img, m: Uint8Array, taken: Uint8Array, garmentL: number): Rim {
  const out: Rim = [];
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const i = y * W + x;
      if (m[i] || taken[i]) continue;
      let near = false;
      let bgL = -1, bgI = -1;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const n = (y + dy) * W + x + dx;
          if (m[n]) near = true;
          else if (!taken[n] && img.lab[n * 3] > bgL) {
            bgL = img.lab[n * 3];
            bgI = n;
          }
        }
      if (!near || bgL < 80) continue;
      const [L, a, b] = [img.lab[i * 3], img.lab[i * 3 + 1], img.lab[i * 3 + 2]];
      if (chroma(a, b) > 12 || L <= garmentL) continue;
      const t = Math.max(0, Math.min(1, (bgL - L) / (bgL - garmentL)));
      if (t < 0.04) continue;
      out.push({ i, t, bg: [img.px[bgI * 3], img.px[bgI * 3 + 1], img.px[bgI * 3 + 2]] });
    }
  return out;
}

const chroma = (a: number, b: number) => Math.hypot(a, b);
const hue = (a: number, b: number) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;

/* Per-look rules. Boxes are in photograph pixels (520 × 1024). */
const TIE_BOX: Record<LookId, Box> = {
  taupe: { x0: 190, x1: 230, y0: 158, y1: 216 },
  navy: { x0: 198, x1: 236, y0: 164, y1: 246 },
  burgundy: { x0: 194, x1: 230, y0: 158, y1: 222 },
};

function tieMask(look: LookId, img: Img) {
  const box = TIE_BOX[look];
  const test: Record<LookId, Test> = {
    // Black silk with pale dots: dark, or a dot surrounded by the tie.
    taupe: (L) => L < 36,
    // Blue micro-dot: bluer and lighter than the navy knit around it.
    navy: (L, a, b) => b < -8 && L > 26 && L < 62,
    // Black pin-dot against burgundy: dark and not red.
    burgundy: (L, a) => L < 34 && a < 10,
  };
  return fillHoles(keepLarge(classify(img, box, test[look]), 120), 60);
}

const TORSO: Record<LookId, Box> = {
  // y1 is the last row of the hem rib; below it the trousers begin.
  taupe: { x0: 60, x1: 360, y0: 128, y1: 449 },
  navy: { x0: 30, x1: 380, y0: 128, y1: 457 },
  burgundy: { x0: 40, x1: 385, y0: 128, y1: 451 },
};

function sweaterMask(look: LookId, img: Img, tie: Uint8Array) {
  // The knit's own colour...
  const core: Record<LookId, Test> = {
    // Grey-taupe knit: neutral, mid-tone. Skin is warmer, the shirt lighter.
    taupe: (L, a, b) => L > 20 && L < 82 && chroma(a, b) < 16 && !(a > 7 && b > 10),
    // Navy knit: dark and blue.
    navy: (L, a, b) => L < 40 && b < -3 && a > -6,
    // Burgundy knit: red leaning to blue; skin and beard lean to yellow.
    burgundy: (L, a, b) => L < 45 && a > 6 && (hue(a, b) > 315 || hue(a, b) < 25),
  };
  // ...and its deepest folds, which are near black. These are only taken
  // above the knit's lowest row in each column, so they never reach into
  // dark trousers below a curved hem.
  const shadow: Partial<Record<LookId, Test>> = {
    // Below the beard line only.
    taupe: (L, a, b, x, y) => y > 145 && L <= 24 && chroma(a, b) < 14,
    navy: (L, a, b) => L < 20 && chroma(a, b) < 14,
    burgundy: (L, a, b) => L < 22 && a > -2 && b < 6,
  };
  const m = keepLarge(classify(img, TORSO[look], core[look]), 4000);
  const deep = shadow[look];
  if (deep) {
    const bottom = new Int32Array(W).fill(-1);
    for (let i = 0; i < W * H; i++) if (m[i]) bottom[i % W] = Math.max(bottom[i % W], (i / W) | 0);
    const s = classify(img, TORSO[look], (L, a, b, x, y, ...rest) => y <= bottom[x] && deep(L, a, b, x, y, ...rest));
    for (let i = 0; i < W * H; i++) if (s[i]) m[i] = 1;
  }
  return minus(fillHoles(keepLarge(m, 4000), 350), tie);
}

/** Pixels of the mask on its outer edge: those touching neither the mask nor another garment. */
function outerEdge(m: Uint8Array, taken: Uint8Array) {
  const out = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!m[i]) continue;
      for (const n of [i - 1, i + 1, i - W, i + W]) if (!m[n] && !taken[n]) out[i] = 1;
    }
  return out;
}

const HEM: Record<LookId, number> = { taupe: 936, navy: 934, burgundy: 924 };
const LEGS: Record<LookId, Box> = {
  taupe: { x0: 90, x1: 330, y0: 436, y1: HEM.taupe },
  navy: { x0: 80, x1: 340, y0: 440, y1: HEM.navy },
  burgundy: { x0: 85, x1: 335, y0: 432, y1: HEM.burgundy },
};

function trousersMask(look: LookId, img: Img, sweater: Uint8Array) {
  const test: Record<LookId, Test> = {
    // Black wool: dark and neutral; the loafers are warm brown.
    taupe: (L, a, b) => L < 30 && chroma(a, b) < 9,
    // Ivory: light and warm, but not the white backdrop.
    navy: (L, a, b, x, y, r, g, bl) => L > 62 && L < 97 && b > 1.2 && !(r > 248 && g > 248 && bl > 244) && chroma(a, b) < 20,
    // Charcoal wool: dark and neutral.
    burgundy: (L, a, b) => L < 34 && chroma(a, b) < 8,
  };
  const m = keepLarge(classify(img, LEGS[look], test[look]), 3000);
  return minus(fillHoles(m, 150), sweater);
}

/* ───────────── colour transfer ───────────── */

type Stats = { mean: number[]; sd: number[] };

function stats(img: Img, m: Uint8Array): Stats {
  const s = [0, 0, 0], q = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < W * H; i++) {
    if (!m[i]) continue;
    n++;
    for (let c = 0; c < 3; c++) {
      const v = img.lab[i * 3 + c];
      s[c] += v;
      q[c] += v * v;
    }
  }
  const mean = s.map((v) => v / n);
  return { mean, sd: q.map((v, c) => Math.sqrt(Math.max(1e-6, v / n - mean[c] ** 2))) };
}

/* ───────────── run ───────────── */

const imgs = {} as Record<LookId, Img>;
const masks = {} as Record<LookId, Record<Piece, Uint8Array>>;
for (const look of LOOKS) {
  const img = (imgs[look] = await load(look));
  const tie = tieMask(look, img);
  const sweater = sweaterMask(look, img, tie);
  const trousers = trousersMask(look, img, sweater);
  masks[look] = { sweater, trousers, tie };
}

// Hand-tuned masks for the three atelier looks, read by generate-colors.mts.
// Rim pixels (the anti-aliased edge against the backdrop) are kept apart,
// with their garment share as the value, so the edge can be un-mixed.
const pieces: Piece[] = ["sweater", "trousers", "tie"];
for (const look of LOOKS) {
  const dir = new URL(`../scripts/masks/${look}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (const p of pieces) {
    const m = masks[look][p];
    const from = stats(imgs[look], m);
    const taken = new Uint8Array(W * H);
    for (const q of pieces) if (q !== p) masks[look][q].forEach((v, i) => v && (taken[i] = 1));
    const out = Buffer.alloc(W * H * 2); // channel 0: core mask, channel 1: rim share
    if (from.mean[0] < 70) {
      const outer = outerEdge(m, taken);
      const core = minus(m, outer);
      for (let i = 0; i < W * H; i++) out[i * 2] = core[i] ? 255 : 0;
      for (const { i, t } of rim(imgs[look], core, taken, from.mean[0])) out[i * 2 + 1] = Math.round(t * 255);
      // Outer pixels that are not rim stay fabric.
      for (let i = 0; i < W * H; i++) if (outer[i] && !out[i * 2 + 1]) out[i * 2] = 255;
    } else {
      for (let i = 0; i < W * H; i++) out[i * 2] = m[i] ? 255 : 0;
    }
    await sharp(out, { raw: { width: W, height: H, channels: 2 } }).png().toFile(fileURLToPath(new URL(`${p}.png`, dir)));
  }
}
console.log("atelier masks written for", LOOKS.join(", "));
