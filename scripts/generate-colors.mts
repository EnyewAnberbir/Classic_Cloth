// Makes every colourway in the catalog that was not photographed.
//
// 1. Product photographs. For each colour whose image is under
//    /showroom/<look>/colors/, the piece's own photograph is recoloured: the
//    garment's main colour is moved to the new one in Lab, so texture, folds
//    and shading stay, while soles, zips and hardware keep their colour.
// 2. The model. Each piece is found on its look's full-outfit photograph and
//    repainted in every other colourway, as a transparent layer the size of the
//    photograph: public/showroom/<look>/tint/<file>-<colour>.webp. The three
//    atelier looks use the hand-tuned masks in scripts/masks/ (atelier-masks.mts).
// 3. src/data/tints.ts lists the layers that exist, for the showroom.
//
// Run: npm run colors            (add --debug to write previews to $COLORS_DEBUG or ./.colors-debug)
import sharp from "sharp";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { looks, slugify, type Look, type LookPieceRef } from "../src/data/looks.ts";
import { products } from "../src/data/seed.ts";
import type { ColorOption, Product, Silhouette } from "../src/lib/types.ts";
import { shoeMask, type ShoeTune } from "./shoe-mask.mts";

const root = new URL("../public/", import.meta.url);
const file = (path: string) => fileURLToPath(new URL(`.${path}`, root));
const debug = process.argv.includes("--debug");
const dbg = process.env.COLORS_DEBUG ?? ".colors-debug";
if (debug) mkdirSync(dbg, { recursive: true });

/* ───────────── colour ───────────── */

type Lab = [number, number, number];
const toLin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
const fi = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));

function lab(r: number, g: number, b: number): Lab {
  const R = toLin(r), G = toLin(g), B = toLin(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function rgb(L: number, a: number, bb: number): [number, number, number] {
  const y = (L + 16) / 116, x = y + a / 500, z = y - bb / 200;
  const X = fi(x) * 0.95047, Y = fi(y), Z = fi(z) * 1.08883;
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(toSrgb(Math.max(0, v)))));
  return [c(3.2406 * X - 1.5372 * Y - 0.4986 * Z), c(-0.9689 * X + 1.8758 * Y + 0.0415 * Z), c(0.0557 * X - 0.204 * Y + 1.057 * Z)];
}
const hexLab = (hex: string) => lab(...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]));
/** Colour distance that forgives shading: lightness counts for less than hue. */
const dist = (p: Lab, q: Lab, kL = 0.45) => Math.hypot((p[0] - q[0]) * kL, p[1] - q[1], p[2] - q[2]);

/* ───────────── images ───────────── */

type Img = { w: number; h: number; px: Buffer; lab: Float32Array };

async function load(path: string): Promise<Img> {
  const { data, info } = await sharp(file(path)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = new Float32Array(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i++) out.set(lab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]), i * 3);
  return { w: info.width, h: info.height, px: data, lab: out };
}
const at = (img: Img, i: number): Lab => [img.lab[i * 3], img.lab[i * 3 + 1], img.lab[i * 3 + 2]];

/** The white backdrop: near-white pixels connected to the border. */
function backdrop(img: Img) {
  const { w, h } = img;
  const m = new Uint8Array(w * h);
  const pale = (i: number) => {
    const [L, a, b] = at(img, i);
    // Strict, so the brightest highlights on pale cloth are not mistaken for the backdrop.
    return L > 95 && Math.hypot(a, b) < 4.5;
  };
  const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop()!;
    if (m[i] || !pale(i)) continue;
    m[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - w);
    if (y < h - 1) stack.push(i + w);
  }
  return m;
}

function components(m: Uint8Array, w: number, h: number, min: number) {
  const seen = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || seen[s]) continue;
    const comp: number[] = [], stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      comp.push(i);
      const x = i % w;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || !m[n] || seen[n]) continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    if (comp.length >= min) for (const i of comp) out[i] = 1;
  }
  return out;
}
function fillHoles(m: Uint8Array, w: number, h: number, max: number) {
  const inv = m.map((v) => (v ? 0 : 1));
  const big = components(inv, w, h, max);
  return m.map((v, i) => (v || (inv[i] && !big[i]) ? 1 : 0));
}

type Stats = { mean: Lab; sd: Lab; n: number };
function stats(img: Img, m: ArrayLike<number>): Stats {
  const s = [0, 0, 0], q = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < img.w * img.h; i++) {
    if (!m[i]) continue;
    n++;
    for (let c = 0; c < 3; c++) {
      const v = img.lab[i * 3 + c];
      s[c] += v;
      q[c] += v * v;
    }
  }
  const mean = s.map((v) => v / Math.max(1, n)) as Lab;
  return { mean, sd: q.map((v, c) => Math.sqrt(Math.max(1e-6, v / Math.max(1, n) - mean[c] ** 2))) as Lab, n };
}

/** The garment's main colour: the largest of three colour clusters in the object. */
function dominant(img: Img, m: Uint8Array): Lab {
  const pts: Lab[] = [];
  const stepPx = Math.max(1, Math.floor(Math.sqrt((img.w * img.h) / 40000)));
  for (let i = 0; i < img.w * img.h; i += stepPx) if (m[i]) pts.push(at(img, i));
  if (!pts.length) return [50, 0, 0];
  const sorted = [...pts].sort((a, b) => a[0] - b[0]);
  let c: Lab[] = [sorted[Math.floor(pts.length * 0.15)], sorted[Math.floor(pts.length * 0.5)], sorted[Math.floor(pts.length * 0.85)]];
  let count = [0, 0, 0];
  for (let it = 0; it < 12; it++) {
    const sum = c.map(() => [0, 0, 0]);
    count = [0, 0, 0];
    for (const p of pts) {
      let best = 0;
      for (let k = 1; k < 3; k++) if (dist(p, c[k], 1) < dist(p, c[best], 1)) best = k;
      count[best]++;
      for (let d = 0; d < 3; d++) sum[best][d] += p[d];
    }
    c = c.map((old, k) => (count[k] ? (sum[k].map((v) => v / count[k]) as Lab) : old));
  }
  return c[count.indexOf(Math.max(...count))];
}

/* ───────────── colour transfer ───────────── */

/**
 * Where the new colour sits for this photograph. The photograph's garment is
 * lighter or darker than its catalog hex; the new colour keeps that offset,
 * so a colour reads the same next to the one that was photographed.
 */
function target(src: Lab, wornHex: string, newHex: string): Lab {
  const worn = hexLab(wornHex), next = hexLab(newHex);
  return [
    Math.max(4, Math.min(97, next[0] + (src[0] - worn[0]) * 0.8)),
    next[1] + (src[1] - worn[1]) * 0.25,
    next[2] + (src[2] - worn[2]) * 0.25,
  ];
}

/** Moves one pixel from the source fabric to the new one, keeping its shading. */
function shift(p: Lab, src: Stats, to: Lab, toSd?: Lab, fixedKL?: number, kC = 0.4): [number, number, number] {
  const kL = fixedKL ?? (toSd
    ? Math.min(1.2, Math.max(0.6, toSd[0] / src.sd[0]))
    : Math.min(1.5, Math.max(0.45, ((to[0] + 14) / (src.mean[0] + 14)) ** 0.7)));
  const L = (p[0] - src.mean[0]) * kL + to[0];
  return rgb(Math.max(0, Math.min(100, L)), (p[1] - src.mean[1]) * kC + to[1], (p[2] - src.mean[2]) * kC + to[2]);
}

/* ───────────── 1. product photographs ───────────── */

const wornHexOf = (product: Product, photo: string) =>
  product.colors.find((c) => c.image === photo)?.hex ?? product.colors[0].hex;

async function recolourProduct(product: Product, color: ColorOption) {
  const [, , lookId, , name] = color.image!.split("/");
  const fileName = name.replace(/\.webp$/, "").replace(new RegExp(`-${slugify(color.name)}$`), "");
  const photo = `/showroom/${lookId}/${fileName}.png`;
  const img = await load(photo);
  const bg = backdrop(img);
  const object = bg.map((v) => (v ? 0 : 1));
  const dom = dominant(img, object);
  // The main colour, softly: full weight near the garment colour, none on hardware.
  const thr = 20;
  const weight = new Float32Array(img.w * img.h);
  for (let i = 0; i < img.w * img.h; i++) {
    if (!object[i]) continue;
    const d = dist(at(img, i), dom, 0.3);
    weight[i] = d < thr ? 1 : d > thr * 1.7 ? 0 : 1 - (d - thr) / (thr * 0.7);
  }
  const main = Uint8Array.from(weight, (v) => (v > 0.5 ? 1 : 0));
  const src = stats(img, main);
  const to = target(src.mean, wornHexOf(product, photo), color.hex);
  const out = Buffer.from(img.px);
  for (let i = 0; i < img.w * img.h; i++) {
    const wgt = weight[i];
    if (wgt <= 0) continue;
    const c = shift(at(img, i), src, to);
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.round(c[k] * wgt + img.px[i * 3 + k] * (1 - wgt));
  }
  // Edge pixels are part garment, part white backdrop: swap the garment share.
  const toRgb = rgb(...to);
  for (let i = 0; i < img.w * img.h; i++) {
    // Only the rim against the backdrop: never a sole, zip or button beside the fabric.
    if (weight[i] > 0.5 || !nearMask(main, img.w, img.h, i)) continue;
    if (!bg[i] && !nearMask(bg, img.w, img.h, i)) continue;
    const L = img.lab[i * 3];
    const t = Math.max(0, Math.min(1, (98 - L) / Math.max(4, 98 - src.mean[0])));
    if (t < 0.03) continue;
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.round(t * toRgb[k] + (1 - t) * 252);
  }
  mkdirSync(file(`/showroom/${lookId}/colors/`), { recursive: true });
  await sharp(out, { raw: { width: img.w, height: img.h, channels: 3 } }).webp({ quality: 88 }).toFile(file(color.image!));
}

function nearMask(m: Uint8Array, w: number, h: number, i: number) {
  const x = i % w, y = (i / w) | 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[ny * w + nx]) return true;
    }
  return false;
}

/* ───────────── 2. the garments on the model ───────────── */

type Box = [x0: number, y0: number, x1: number, y1: number];
/** Where each kind of piece is looked for on a single figure, as fractions of the photograph. */
const BAND: Partial<Record<Silhouette, [number, number]>> = {
  knit: [0.11, 0.56], shirt: [0.11, 0.56], jacket: [0.11, 0.6], tee: [0.11, 0.56], hoodie: [0.11, 0.56],
  coat: [0.11, 0.9], pants: [0.4, 0.95], skirt: [0.4, 0.88], dress: [0.11, 0.92],
  shoes: [0.86, 1], bag: [0.2, 0.92], tie: [0.13, 0.32],
};
/** Pieces too small to repaint on the model; their product photographs still change. */
const SKIP = new Set<Silhouette>(["watch", "jewellery"]);

/** Per-look corrections, by piece file: a box, a colour tolerance, or both. */
/** skin: below this height (a fraction of the frame), skin tones are taken for the cloth. */
type Tune = {
  box?: Box; thr?: number; kL?: number; skin?: number;
  /** Least colourfulness (Lab chroma): pale leather is faintly warm, the floor's shadow is grey. */
  chroma?: number;
  /** Not repainted on the model: nothing tells it apart there (white shoes on a white floor). */
  off?: true;
  /** Darkest the piece gets (Lab L): white shoes are lighter than the shadow they cast. */
  minL?: number;
  /**
   * Where skin and hair are still told apart from the cloth when `skin` turns
   * that off; there, anything darker than the cloth's shadows (L 40) is hair.
   */
  skinZones?: Box[];
};
// Garments that end at a measured row of the 1024-high photograph.
const hem = (y: number) => y / 1024;

/**
 * Shoes, cut by outline (scripts/shoe-mask.mts). Where shoe and cloth are one
 * tone, the cloth's hem is measured on the photograph: a row, or one per foot.
 */
const SHOE_TUNE: Record<string, Record<string, ShoeTune>> = {
  taupe: { loafers: { hem: 941 } },
  burgundy: { loafers: { hem: 930 } },
  "olive-bomber": {
    sneakers: {
      hem: [913, 884],
      outline: [
        [[0.397, 905], [0.381, 950], [0.378, 965], [0.379, 977], [0.388, 983], [0.436, 987], [0.484, 985], [0.488, 973], [0.481, 950], [0.471, 905]],
        [[0.506, 870], [0.488, 907], [0.494, 927], [0.519, 943], [0.551, 958], [0.603, 964], [0.654, 962], [0.657, 950], [0.641, 933], [0.603, 893], [0.577, 870]],
      ],
    },
  },
  "charcoal-overcoat": { boots: { hem: [916, 906] } },
  "forest-green": { loafers: { hem: [917, 911] } },
  "navy-suit": { shoes: { hem: 918 } },
  "suede-black": { boots: { hem: [902, 906] } },
  "ivory-women": { loafers: { hem: [940, 930] } },
  // Grey trousers fall over the white sneakers: grey shades into white, so the hem is drawn.
  "charcoal-women": { sneakers: { outline: [
        [[0.392, 915], [0.376, 953], [0.373, 967], [0.376, 978], [0.396, 985], [0.438, 987], [0.473, 985], [0.480, 972], [0.480, 953], [0.476, 915]],
        [[0.509, 915], [0.507, 950], [0.512, 963], [0.535, 972], [0.580, 982], [0.645, 987], [0.709, 987], [0.729, 980], [0.726, 967], [0.697, 947], [0.658, 932], [0.633, 915]],
      ], hemLine: [[0.25, 940], [0.33, 940], [0.38, 940], [0.4, 938], [0.45, 936], [0.49, 932], [0.51, 945], [0.53, 955], [0.56, 953], [0.58, 932], [0.65, 930], [0.68, 940], [0.8, 945]] } },
  // Knee-high boots under a full skirt.
  "burgundy-women": { boots: { top: 760, hem: [780, 789] } },
  "black-evening-women": { sandals: { darkBelow: 32 } },
  "linen-sand": { loafers: { hem: [925, 915] } },
  "sage-women": { heels: { skinMargin: 1, hemLine: [[0.2, 870], [0.385, 870], [0.395, 935], [0.47, 938], [0.475, 900], [0.49, 905], [0.5, 950], [0.6, 946], [0.7, 946]] } },
  "monochrome-couple": { "her-heels": { hem: [931, 922] } },
  "camel-couple": { "her-boots": { hem: 874 }, "his-shoes": { hem: [911, 917] } },
  "olive-sand-couple": {
    // Wide trousers fall over the sides of her sneakers.
    "her-sneakers": { shadowEdge: 5, hemLine: [[0, 950], [0.08, 950], [0.095, 941], [0.13, 943], [0.15, 952], [0.165, 958], [0.175, 960], [0.2, 955], [0.25, 943], [0.28, 935], [0.36, 935], [0.375, 945], [0.4, 948], [0.5, 948]] },
    "his-sneakers": { hem: [901, 903] },
  },
  "burgundy-charcoal-couple": { "his-loafers": { hem: 912 } },
  "black-tie-couple": { "his-shoes": { hem: [906, 918] } },
}
const TUNE: Record<string, Record<string, Tune>> = {
  // Shaded pale cotton and linen.
  "olive-bomber": { "bomber-jacket": { thr: 21, kL: 0.38 }, trousers: { thr: 26, kL: 0.22 } },
  "linen-sand": { trousers: { thr: 26, kL: 0.22 } },
  // A charcoal coat open over black: the roll neck and trousers show down the middle.
  "charcoal-overcoat": {
    overcoat: { thr: 20 },
    turtleneck: { box: [0.38, 0.12, 0.62, 0.47] },
    trousers: { box: [0.34, 0.47, 0.66, 0.9] },
  },
  // One navy cloth: the jacket ends at the hip, the trousers begin there.
  "navy-suit": { "suit-jacket": { box: [0, 0.11, 1, 0.535] }, "suit-trousers": { box: [0, 0.525, 1, 0.95] } },
  // Satin: the highlights are pale but keep the cloth's hue.
  "black-satin-women": { blouse: { thr: 18, kL: 0.15 }, trousers: { thr: 24, kL: 0.22 }, handbag: { box: [0.04, 0.42, 0.34, 0.62] } },
  "ivory-women": { handbag: { box: [0.06, 0.46, 0.34, 0.7] } },
  "charcoal-women": { handbag: { box: [0.08, 0.24, 0.36, 0.52] }, blazer: { box: [0, 0.11, 1, 0.5] }, trousers: { thr: 20 } },
  "camel-trench-women": { "trench-coat": {
      thr: 22, kL: 0.4, skin: 0,
      // Her hair and neck, and the hand on the bag.
      skinZones: [[0.3, 0.02, 0.72, 0.27], [0.24, 0.44, 0.42, 0.56]],
    }, handbag: { box: [0.04, 0.42, 0.34, 0.64] } },
  "burgundy-women": { clutch: { box: [0.04, 0.36, 0.34, 0.52] } },
  "sage-women": { blouse: { thr: 20, kL: 0.25 }, skirt: { thr: 26, kL: 0.2 }, handbag: { box: [0.02, 0.36, 0.28, 0.54] } },
  "navy-blazer-women": { trousers: { thr: 26, kL: 0.22 } },
  "black-evening-women": { dress: { thr: 18, kL: 0.15 }, clutch: { box: [0.04, 0.34, 0.32, 0.5] } },
  // Camel cloth shades into skin tones: only the heads are kept out.
  "camel-couple": {
    "her-coat": { box: [0, 0.11, 0.485, 0.9], thr: 26, kL: 0.28, skin: 0 },
    "his-coat": { box: [0.485, 0.11, 1, 0.9], thr: 24, kL: 0.32, skin: 0 },
    "her-skirt": { box: [0, 0.4, 0.485, hem(874)] },
  },
  "navy-summer-couple": { "his-shirt": { thr: 24, kL: 0.2 } },
  "olive-sand-couple": { "her-cardigan": { box: [0, 0.11, 0.47, 0.56] }, "her-trousers": { box: [0, 0.4, 0.47, hem(955)], thr: 24, kL: 0.22 }, "his-overshirt": { box: [0.47, 0.11, 1, 0.56], thr: 25, kL: 0.3 }, "his-trousers": { box: [0.47, 0.4, 1, hem(902)], thr: 24, kL: 0.22 } },
  "burgundy-charcoal-couple": {
    "her-blouse": { thr: 26, kL: 0.12 },
    "his-trousers": { box: [0.44, 0.4, 1, hem(912)] },
  },
  "black-tie-couple": {
    "her-gown": { thr: 18, kL: 0.15 },
    "her-clutch": { box: [0, 0.48, 0.2, 0.64] },
    "his-jacket": { box: [0.44, 0.11, 1, 0.555] },
  },
};

const skin = (p: Lab) => p[0] > 30 && p[0] < 92 && p[1] > 6 && p[2] > 8 && p[1] / p[2] > 0.5 && p[1] < 32;

type Person = { head: Box; neck: Box; skin: Lab; hair: Lab | null };

/**
 * The faces in a photograph, from the skin in its top third, with each face's
 * skin and hair colour. Garments never reach into a head, and a pixel closer to
 * the skin or hair than to the garment is left alone, so hands, necks and long
 * hair over a shoulder keep their colour.
 */
function people(img: Img, bg: Uint8Array, count: number): Person[] {
  const { w, h } = img;
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * Math.floor(h * 0.3); i++) if (!bg[i] && skin(at(img, i))) m[i] = 1;
  const big = components(m, w, h, (w * h) / 900);
  // Split the skin into faces by connected component.
  const label = new Int32Array(w * h).fill(-1);
  const faces: { x0: number; y0: number; x1: number; y1: number; px: number[] }[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!big[s] || label[s] !== -1) continue;
    const f = { x0: w, y0: h, x1: 0, y1: 0, px: [] as number[] };
    const stack = [s];
    label[s] = faces.length;
    while (stack.length) {
      const i = stack.pop()!;
      f.px.push(i);
      const x = i % w, y = (i / w) | 0;
      f.x0 = Math.min(f.x0, x); f.x1 = Math.max(f.x1, x); f.y0 = Math.min(f.y0, y); f.y1 = Math.max(f.y1, y);
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || !big[n] || label[n] !== -1) continue;
        label[n] = faces.length;
        stack.push(n);
      }
    }
    faces.push(f);
  }
  // Faces start near the top of the frame; skin-coloured cloth (camel, tan) starts lower down.
  const heads = faces
    .filter((f) => f.y0 < h * 0.13 && f.px.length > (w * h) / 700)
    .sort((a, b) => b.px.length - a.px.length)
    .slice(0, count);
  return heads.map((f) => {
    // The face alone: a full-length photograph puts it in roughly the top tenth.
    // Measured there, so a collar the skin runs into does not widen the head.
    const chin = f.y0 + h * 0.085;
    const facePx = f.px.filter((i) => Math.floor(i / w) <= chin);
    let x0 = w, x1 = 0;
    // The width from the upper face only: shoulders in skin-toned cloth can touch the jaw.
    for (const i of facePx) {
      if (Math.floor(i / w) > f.y0 + h * 0.055) continue;
      x0 = Math.min(x0, i % w);
      x1 = Math.max(x1, i % w);
    }
    const fw = x1 - x0;
    const hairPx: Lab[] = [];
    forBox(w, h, [(x0 - fw * 0.1) / w, Math.max(0, f.y0 - h * 0.03) / h, (x1 + fw * 0.1) / w, f.y0 / h], (i) => {
      const p = at(img, i);
      if (!bg[i] && !skin(p) && p[0] < 55) hairPx.push(p);
    });
    const mean = (ps: Lab[]) => [0, 1, 2].map((k) => ps.reduce((acc, p) => acc + p[k], 0) / ps.length) as Lab;
    return {
      head: [(x0 - fw * 0.4) / w, 0, (x1 + fw * 0.4) / w, (chin + h * 0.006) / h],
      neck: [(x0 + fw * 0.15) / w, chin / h, (x1 - fw * 0.15) / w, (chin + h * 0.06) / h],
      skin: mean(facePx.map((i) => at(img, i))),
      hair: hairPx.length > 80 ? mean(hairPx) : null,
    };
  });
}

/** Inside the ellipse a box encloses: a head, without the shoulders in its corners. */
const inOval = (w: number, h: number, i: number, [x0, y0, x1, y1]: Box) => {
  const x = (i % w) / w, y = Math.floor(i / w) / h;
  const rx = (x1 - x0) / 2, ry = y1 - y0;
  return ((x - (x0 + rx)) / rx) ** 2 + ((y - y0) / ry) ** 2 <= 1;
};

/** Inside the neck: a box narrowing downward, so a collar either side stays cloth. */
const inNeck = (w: number, h: number, i: number, [x0, y0, x1, y1]: Box) => {
  const x = (i % w) / w, y = Math.floor(i / w) / h;
  if (y < y0 || y > y1) return false;
  const half = ((x1 - x0) / 2) * (1 - 0.6 * ((y - y0) / (y1 - y0)));
  return Math.abs(x - (x0 + x1) / 2) <= half;
};

const inBox = (w: number, h: number, i: number, [x0, y0, x1, y1]: Box) => {
  const x = (i % w) / w, y = Math.floor(i / w) / h;
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
};

type Found = { core: Uint8Array; rim: Float32Array };

async function savedMask(lookId: string, piece: LookPieceRef, img: Img): Promise<Found | null> {
  const path = fileURLToPath(new URL(`./masks/${lookId}/${piece.file}.png`, import.meta.url));
  if (!existsSync(path)) return null;
  const { data } = await sharp(path).raw().toBuffer({ resolveWithObject: true });
  const ch = data.length / (img.w * img.h);
  const core = new Uint8Array(img.w * img.h), rim = new Float32Array(img.w * img.h);
  for (let i = 0; i < img.w * img.h; i++) {
    core[i] = data[i * ch] > 127 ? 1 : 0;
    rim[i] = ch > 1 ? data[i * ch + 1] / 255 : 0;
  }
  return { core, rim };
}

async function findPieces(look: Look, img: Img, byPiece: Map<string, Product>) {
  const bg = backdrop(img);
  const { w, h } = img;
  const couple = look.category === "couple";
  const found = new Map<string, Found>();
  const todo: { piece: LookPieceRef; box: Box; seed: Lab; thr: number; kL: number; skin: number; chroma: number; minL: number; skinZones: Box[] }[] = [];
  const folk = people(img, bg, couple ? 2 : 1);

  for (const piece of look.pieces) {
    const product = byPiece.get(piece.productSlug);
    const s = product?.silhouette;
    if (!product || !s || SKIP.has(s)) continue;
    const saved = await savedMask(look.id, piece, img);
    if (saved) {
      found.set(piece.file, saved);
      continue;
    }
    if (s === "shoes") {
      const tune = SHOE_TUNE[look.id]?.[piece.file] ?? {};
      const photo = await load(piece.image);
      const seed = dominant(photo, backdrop(photo).map((v) => (v ? 0 : 1)));
      const side = couple ? (piece.file.startsWith("her-") ? "left" : "right") : null;
      // The wearer's skin: in a couple, the face on their side of the frame.
      const wearer = side
        ? folk.find((p) => ((p.head[0] + p.head[2]) / 2 < 0.5) === (side === "left"))
        : folk[0];
      const { core, silhouette, layers } = shoeMask({ img, seed, skin: wearer?.skin ?? null, side, tune });
      if (debug) {
        // Floor blue, cloth and skin above green, outline black, pair red, repainted part yellow.
        const viz = Buffer.from(img.px);
        for (let i = 0; i < w * h; i++) {
          const c = core[i] ? [255, 220, 0] : silhouette[i] ? [230, 0, 0] : layers.barrier[i] ? [0, 0, 0] : layers.floor[i] ? [120, 170, 255] : layers.hung[i] ? [60, 200, 90] : null;
          if (c) viz.set(c, i * 3);
        }
        await sharp(viz, { raw: { width: w, height: h, channels: 3 } }).extract({ left: 0, top: Math.round(h * 0.72), width: w, height: h - Math.round(h * 0.72) }).png().toFile(`${dbg}/shoe-${look.id}-${piece.file}.png`);
      }
      found.set(piece.file, { core, rim: rimOf(img, core, bg) });
      continue;
    }
    if (TINT_SAVED_ONLY.has(look.id)) continue;
    const band = BAND[s];
    if (!band) continue;
    const who = couple ? (piece.file.startsWith("her-") ? "her" : "his") : null;
    const tune = TUNE[look.id]?.[piece.file] ?? {};
    if (tune.off) continue;
    const box: Box = tune.box ?? [who === "his" ? 0.44 : 0, band[0], who === "her" ? 0.56 : 1, band[1]];
    // The colour to look for: the product photograph's, then refined on the model itself.
    const photo = await load(piece.image);
    let seed = dominant(photo, backdrop(photo).map((v) => (v ? 0 : 1)));
    const near: Lab[] = [];
    forBox(w, h, box, (i) => {
      if (!bg[i] && dist(at(img, i), seed) < 26) near.push(at(img, i));
    });
    if (near.length > 300) seed = [0, 1, 2].map((k) => near.reduce((a, p) => a + p[k], 0) / near.length) as Lab;
    // Pale fabrics shade over a wide range of lightness; judge them more by hue.
    const pale = seed[0] > 68;
    todo.push({ piece, box, seed, thr: tune.thr ?? (pale ? 21 : 16), kL: tune.kL ?? (pale ? 0.3 : 0.45), skin: tune.skin ?? 1, chroma: tune.chroma ?? 0, minL: tune.minL ?? 0, skinZones: tune.skinZones ?? [] });
  }

  // Skin and hair: a pixel nearer to a person than to the garment is the person.
  // body: 1 inside a head; otherwise how near the pixel is to someone's skin or hair (Infinity if not).
  const body = new Uint8Array(w * h);
  const nearBody = new Float32Array(w * h).fill(Infinity);
  // Hair beside the head (all cloth) and over the shoulders (cloth in skin tones, where
  // the skin test is off); nearer to the hair colour than to the cloth's.
  const nearHair = new Float32Array(w * h).fill(Infinity);
  const besideHead = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (bg[i]) continue;
    const p = at(img, i);
    for (const who of folk) {
      if (inOval(w, h, i, who.head) || (inNeck(w, h, i, who.neck) && dist(p, who.skin, 0.3) < 9)) body[i] = 1;
      // Long hair falls beside the head and over the shoulders, not further.
      const [hx0, , hx1, hy1] = who.head, hw = hx1 - hx0;
      if (who.hair && inBox(w, h, i, [hx0 - hw * 0.35, 0, hx1 + hw * 0.35, hy1 + 0.12]))
        nearHair[i] = Math.min(nearHair[i], dist(p, who.hair, 0.6));
      if (inBox(w, h, i, [hx0 - hw * 0.2, 0, hx1 + hw * 0.2, hy1 + 0.03])) besideHead[i] = 1;
      // Skin is pinker than camel or tan cloth, even in its highlights.
      if (p[1] / Math.max(1, p[2]) > 0.56) nearBody[i] = Math.min(nearBody[i], dist(p, who.skin, 0.6));
      if (who.hair && Math.floor(i / w) < h * 0.4) nearBody[i] = Math.min(nearBody[i], dist(p, who.hair, 0.6));
    }
  }

  const skinHere = (t: (typeof todo)[number], i: number) =>
    i < w * h * t.skin || t.skinZones.some((z) => inBox(w, h, i, z));

  // Each pixel goes to the piece whose colour it is closest to, among those that may claim it.
  const owner = new Int16Array(w * h).fill(-1);
  const best = new Float32Array(w * h).fill(Infinity);
  todo.forEach((t, k) => {
    forBox(w, h, t.box, (i) => {
      if (bg[i] || body[i] === 1) return;
      const p = at(img, i);
      const d = dist(p, t.seed, t.kL);
      // A pixel nearer to skin or hair than to the garment is the person.
      if (skinHere(t, i) && nearBody[i] < 12 && nearBody[i] < d) return;
      if (p[0] < t.minL) return;
      if (p[0] < 40 && t.skinZones.some((z) => inBox(w, h, i, z))) return;
      if ((besideHead[i] || t.skin < 1) && nearHair[i] < dist(p, t.seed, 0.6)) return;
      if (t.chroma && Math.hypot(p[1], p[2]) < t.chroma) return;
      if (d < t.thr && d < best[i]) {
        best[i] = d;
        owner[i] = k;
      }
    });
  });
  // Textured cloth (tweed, suede, cable knit) leaves specks the colour test misses,
  // and folds of one piece read as another. Each pixel follows its neighbourhood.
  const R = Math.max(2, Math.round(w / 160));
  const area = (2 * R + 1) ** 2;
  for (let pass = 0; pass < 3; pass++) {
    const sums = todo.map((_, k) => {
      const s = new Int32Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) {
        let row = 0;
        for (let x = 0; x < w; x++) {
          row += owner[y * w + x] === k ? 1 : 0;
          s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row;
        }
      }
      return s;
    });
    const next = Int16Array.from(owner);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (bg[i] || body[i] === 1) continue;
        const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1), ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1);
        let top = -1, most = 0;
        todo.forEach((t, k) => {
          if (!inBox(w, h, i, t.box)) return;
          const s = sums[k];
          const c = s[yb * (w + 1) + xb] - s[ya * (w + 1) + xb] - s[yb * (w + 1) + xa] + s[ya * (w + 1) + xa];
          if (c > most) { most = c; top = k; }
        });
        if (top === -1 || top === owner[i] || most < area * 0.55) continue;
        if (skinHere(todo[top], i) && nearBody[i] < 12 && nearBody[i] < dist(at(img, i), todo[top].seed, todo[top].kL)) continue;
        next[i] = top;
      }
    owner.set(next);
  }
  if (process.argv.includes("--verbose")) {
    const r = (v: number[]) => v.map((x) => x.toFixed(1)).join(",");
    console.log(look.id, "people", folk.map((p) => "skin " + r(p.skin) + " hair " + (p.hair ? r(p.hair) : "-") + " head " + r(p.head)).join(" | "));
    for (const t of todo) console.log("  ", t.piece.file, "seed", r(t.seed), "thr", t.thr, "claimed", owner.filter((o) => o === todo.indexOf(t)).length);
  }
  todo.forEach((t, k) => {
    let m = owner.map((o) => (o === k ? 1 : 0)) as unknown as Uint8Array;
    m = components(Uint8Array.from(m), w, h, Math.max(60, (w * h) / 6000));
    // Holes inside a garment (satin highlights, deep folds) are the garment; skin, hair and other pieces are not.
    m = fillHoles(m, w, h, Math.round(w * h * 0.006));
    for (let i = 0; i < w * h; i++) {
      const person = body[i] === 1 || ((besideHead[i] || t.skin < 1) && nearHair[i] < dist(at(img, i), t.seed, 0.6)) || (skinHere(t, i) && nearBody[i] < 12 && nearBody[i] < dist(at(img, i), t.seed, t.kL));
      const grey = (t.chroma > 0 && Math.hypot(at(img, i)[1], at(img, i)[2]) < t.chroma) || at(img, i)[0] < t.minL ||
        (at(img, i)[0] < 40 && t.skinZones.some((z) => inBox(w, h, i, z)));
      if (bg[i] || person || grey || (owner[i] !== -1 && owner[i] !== k)) m[i] = 0;
    }
    m = components(m, w, h, Math.max(60, (w * h) / 6000));
    found.set(t.piece.file, { core: m, rim: rimOf(img, m, bg) });
  });
  return found;
}

function forBox(w: number, h: number, [x0, y0, x1, y1]: Box, fn: (i: number) => void) {
  for (let y = Math.floor(y0 * h); y < Math.min(h, Math.ceil(y1 * h)); y++)
    for (let x = Math.floor(x0 * w); x < Math.min(w, Math.ceil(x1 * w)); x++) fn(y * w + x);
}

/** Garment share of the anti-aliased pixels between a garment and the white backdrop. */
function rimOf(img: Img, m: Uint8Array, bg: Uint8Array) {
  const { w, h } = img;
  const out = new Float32Array(w * h);
  const garmentL = stats(img, m).mean[0];
  if (garmentL > 70) return out;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (m[i]) continue;
      let nearM = false, nearBg = false;
      for (const n of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) {
        if (m[n]) nearM = true;
        if (bg[n]) nearBg = true;
      }
      if (!nearM || !(nearBg || bg[i])) continue;
      const [L, a, b] = at(img, i);
      if (Math.hypot(a, b) > 14 || L <= garmentL) continue;
      const t = Math.max(0, Math.min(1, (98 - L) / (98 - garmentL)));
      if (t > 0.04) out[i] = t;
    }
  return out;
}

/** Looks whose model is only repainted where a hand-tuned mask exists. */
const TINT_SAVED_ONLY = new Set(["taupe", "navy", "burgundy"]);

/** fixedKL: a set scale for the photographed shading, in place of the one worked out from the colours. */
async function tint(img: Img, m: Found, src: Stats, to: Lab, toSd: Lab | undefined, out: string, fixedKL?: number) {
  const { w, h } = img;
  const buf = Buffer.alloc(w * h * 4);
  const light = src.mean[0] > 70;
  for (let i = 0; i < w * h; i++) {
    if (!m.core[i]) continue;
    buf.set([...shift(at(img, i), src, to, toSd, fixedKL, fixedKL === undefined ? 0.4 : 0.15), 255], i * 4);
  }
  if (light) {
    // A pale garment: feather its edge by a pixel instead of un-mixing it.
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (m.core[i] || !(m.core[i - 1] || m.core[i + 1] || m.core[i - w] || m.core[i + w])) continue;
        buf.set([...shift(at(img, i), src, to, toSd, fixedKL, fixedKL === undefined ? 0.4 : 0.15), 110], i * 4);
      }
  }
  const c = rgb(...to);
  for (let i = 0; i < w * h; i++) {
    const t = m.rim[i];
    if (!t || m.core[i]) continue;
    const bgc = [img.px[i * 3], img.px[i * 3 + 1], img.px[i * 3 + 2]].map((v) => Math.min(255, v + (255 - v) * 0.9));
    buf.set([0, 1, 2].map((k) => Math.round(t * c[k] + (1 - t) * bgc[k])), i * 4);
    buf[i * 4 + 3] = 255;
  }
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(file(out));
}

/**
 * Leather keeps its shine but not its photographed contrast: black calf's highlights
 * would turn white leather to chrome. The new colour gets the spread of light that
 * leather of its own lightness has.
 */
function shoeShading(src: Stats, to: Lab) {
  const spread = to[0] > 75 ? 5 : to[0] > 50 ? 8 : 11;
  return Math.min(0.9, Math.max(0.3, spread / Math.max(1, src.sd[0])));
}

/* ───────────── run ───────────── */

const bySlug = new Map(products.map((p) => [p.slug, p]));
const only = process.argv.find((a) => a.startsWith("--look="))?.slice(7);

// 1. Product photographs.
if (!process.argv.includes("--model-only")) {
  let n = 0;
  for (const product of products)
    for (const color of product.colors) {
      if (!color.image?.includes("/colors/")) continue;
      if (only && !color.image.includes(`/showroom/${only}/`)) continue;
      await recolourProduct(product, color);
      n++;
    }
  console.log(`product colourways: ${n}`);
}

// 2. The model.
const manifest: Record<string, string[]> = {};
const atelierStats = new Map<string, { stats: Stats }>(); // "<slug>:<colour>" → stats of the real garment on its model
const prepared: { look: Look; img: Img; found: Map<string, Found> }[] = [];
for (const look of looks) {
  if (only && look.id !== only && !TINT_SAVED_ONLY.has(look.id)) continue;
  const img = await load(look.model);
  const found = await findPieces(look, img, bySlug);
  prepared.push({ look, img, found });
  for (const piece of look.pieces) {
    const m = found.get(piece.file);
    if (m && TINT_SAVED_ONLY.has(look.id)) atelierStats.set(`${piece.productSlug}:${piece.colorName}`, { stats: stats(img, m.core) });
  }
}

for (const { look, img, found } of prepared) {
  if (only && look.id !== only) continue;
  manifest[look.id] = [];
  mkdirSync(file(`/showroom/${look.id}/tint/`), { recursive: true });
  for (const piece of look.pieces) {
    const m = found.get(piece.file);
    const product = bySlug.get(piece.productSlug);
    if (!m || !product) continue;
    const src = stats(img, m.core);
    if (src.n < 40) continue;
    const worn = product.colors.find((c) => c.name === piece.colorName) ?? product.colors[0];
    for (const color of product.colors) {
      if (color.name === piece.colorName) continue;
      // A colour that is photographed on another model is matched to that photograph.
      const real = atelierStats.get(`${product.slug}:${color.name}`);
      let to = real ? real.stats.mean : target(src.mean, worn.hex, color.hex);
      // Leather on the floor reads true to its swatch: white calf is not studio white.
      if (!real && product.silhouette === "shoes") {
        const next = hexLab(color.hex);
        to = [Math.max(8, Math.min(88, next[0] + (src.mean[0] - hexLab(worn.hex)[0]) * 0.3)), next[1], next[2]];
      }
      const key = `${piece.file}-${slugify(color.name)}`;
      await tint(img, m, src, to, real?.stats.sd, `/showroom/${look.id}/tint/${key}.webp`, product.silhouette === "shoes" ? shoeShading(src, to) : undefined);
      manifest[look.id].push(key);
    }
  }
  if (debug) await preview(look, img, found);
}

if (!only) {
  const body = Object.entries(manifest)
    .map(([id, keys]) => `  ${JSON.stringify(id)}: [\n${keys.map((k) => `    ${JSON.stringify(k)},`).join("\n")}\n  ],`)
    .join("\n");
  writeFileSync(
    new URL("../src/data/tints.ts", import.meta.url),
    `// Generated by scripts/generate-colors.mts. Do not edit by hand.\n// Recoloured garment layers on each look's model: "<file>-<colour>".\nexport const TINTS: Record<string, readonly string[]> = {\n${body}\n};\n`,
  );
}
console.log(`model layers: ${Object.values(manifest).reduce((a, k) => a + k.length, 0)} across ${Object.keys(manifest).length} looks`);

/** Debug: each look's garments marked in turn, and the model in one alternative colour per piece. */
async function preview(look: Look, img: Img, found: Map<string, Found>) {
  const marks: [number, number, number][] = [[255, 0, 200], [0, 200, 255], [255, 160, 0], [0, 220, 90], [140, 60, 255]];
  const viz = Buffer.from(img.px);
  [...found.values()].forEach((m, k) => {
    for (let i = 0; i < img.w * img.h; i++) if (m.core[i]) viz.set(marks[k % marks.length], i * 3);
  });
  const layers = look.pieces
    .map((p) => manifest[look.id].find((key) => key.startsWith(`${p.file}-`)))
    .filter((k): k is string => !!k)
    .map((k) => ({ input: file(`/showroom/${look.id}/tint/${k}.webp`) }));
  const tinted = await sharp(img.px, { raw: { width: img.w, height: img.h, channels: 3 } }).composite(layers).png().toBuffer();
  const pair = await sharp({ create: { width: img.w * 3, height: img.h, channels: 3, background: "#fff" } })
    .composite([
      { input: await sharp(img.px, { raw: { width: img.w, height: img.h, channels: 3 } }).png().toBuffer(), left: 0, top: 0 },
      { input: await sharp(viz, { raw: { width: img.w, height: img.h, channels: 3 } }).png().toBuffer(), left: img.w, top: 0 },
      { input: tinted, left: img.w * 2, top: 0 },
    ])
    .png()
    .toBuffer();
  await sharp(pair).resize({ height: 512 }).png().toFile(`${dbg}/${look.number}-${look.id}.png`);
}
