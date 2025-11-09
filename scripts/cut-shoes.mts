// Cuts the shoes worn in a look out of its model photograph, for looks whose
// shoes were never photographed on their own (and match no shoe that was). Writes
// public/showroom/<look>/<file>.png: the pair on white, like the other pieces.
// Run: node scripts/cut-shoes.mts
import sharp from "sharp";
import { fileURLToPath } from "node:url";

type Cut = {
  look: string;
  file: string;
  /** Who, in a couple photograph: the left (her) or right (his) figure. */
  side?: "left" | "right";
  /**
   * Where the garment above ends, in pixel rows of the 1024-high photograph,
   * for the left and right foot. Needed where shoe and garment are the same
   * tone; otherwise the garment is told apart by its colour.
   */
  hem?: [left: number, right: number];
  /** The first column of the figure, where another figure stands close by. */
  from?: number;
};

export const CUTS: Cut[] = [
  { look: "monochrome-couple", file: "his-loafers", side: "right" },
  { look: "camel-couple", file: "her-boots", side: "left", hem: [873, 873] },
  { look: "camel-couple", file: "his-shoes", side: "right", hem: [911, 917] },
  { look: "navy-summer-couple", file: "his-loafers", side: "right", hem: [921, 921] },
  { look: "olive-sand-couple", file: "his-sneakers", side: "right", hem: [901, 903] },
  { look: "black-tie-couple", file: "his-shoes", side: "right", hem: [906, 918], from: 282 },
];

type Lab = [number, number, number];
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
function lab(r: number, g: number, b: number): Lab {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dist = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const skin = (p: Lab) => p[0] > 30 && p[0] < 92 && p[1] > 6 && p[2] > 8 && p[1] / p[2] > 0.5 && p[1] < 32;

const pub = (p: string) => fileURLToPath(new URL(`../public${p}`, import.meta.url));

/** Flood from `seeds` through pixels that pass `ok`, within `inside`. */
function flood(w: number, h: number, seeds: number[], ok: (i: number) => boolean, inside: (x: number, y: number) => boolean) {
  const hit = new Uint8Array(w * h);
  const stack = [...seeds];
  while (stack.length) {
    const i = stack.pop()!;
    if (i < 0 || i >= w * h || hit[i]) continue;
    const x = i % w, y = (i / w) | 0;
    if (!inside(x, y) || !ok(i)) continue;
    hit[i] = 1;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    stack.push(i - w, i + w);
  }
  return hit;
}

async function cut(c: Cut) {
  const { data, info } = await sharp(pub(`/showroom/${c.look}/full-outfit.png`))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px: Lab[] = new Array(w * h);
  for (let i = 0; i < w * h; i++) px[i] = lab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const all = () => true;

  // The studio white, traced in from the edges, so white shoes are not taken for it.
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const bg = flood(w, h, edge, (i) => px[i][0] > 95.5 && Math.hypot(px[i][1], px[i][2]) < 4.5, all);

  const top = Math.round(h * 0.82);
  // The figure's columns: in a couple, either side of the widest gap near the middle.
  const used = Array.from({ length: w }, (_, x) => {
    for (let y = top; y < h; y++) if (!bg[y * w + x]) return true;
    return false;
  });
  let x0 = 0, x1 = w;
  if (c.side) {
    let gap = { a: w / 2, b: w / 2 };
    for (let x = Math.round(w * 0.3); x < w * 0.7; x++) {
      if (used[x]) continue;
      let e = x;
      while (e < w && !used[e]) e++;
      if (e - x > gap.b - gap.a) gap = { a: x, b: e };
      x = e;
    }
    [x0, x1] = c.side === "left" ? [0, gap.a] : [c.from ?? gap.b, w];
  }
  // Left and right foot either side of the middle of the figure.
  let ux0 = x1, ux1 = x0;
  for (let x = x0; x < x1; x++) if (used[x]) { ux0 = Math.min(ux0, x); ux1 = Math.max(ux1, x); }
  const mid = (ux0 + ux1) / 2;
  const hemAt = (x: number) => (c.hem ? c.hem[x < mid ? 0 : 1] : top);
  const inFigure = (x: number, y: number) => x >= x0 && x < x1 && y >= top;

  // What hangs above the shoes, cloth or bare legs: flooded down from the top of
  // the cut. With hems, by position (and bare skin below them); otherwise by colour.
  const band: Lab[] = [];
  for (let y = top - 16; y < top; y++) for (let x = x0; x < x1; x++) if (!bg[y * w + x]) band.push(px[y * w + x]);
  const seeds: number[] = [];
  for (let x = x0; x < x1; x++) seeds.push(top * w + x);
  const garment = flood(
    w,
    h,
    seeds,
    (i) => {
      if (bg[i]) return false;
      const x = i % w, y = (i / w) | 0;
      if (y < hemAt(x)) return true;
      return skin(px[i]) || (!c.hem && band.some((q) => dist(px[i], q) < 8));
    },
    inFigure,
  );

  const keep = (i: number) => {
    const x = i % w, y = (i / w) | 0;
    return inFigure(x, y) && !bg[i] && !garment[i];
  };
  // Everything below the garment stays as photographed (white shoes can be as
  // white as the studio), with the studio's off-white lifted to pure white.
  const lift = (v: number) => Math.min(255, Math.round((v * 255) / 247));
  const out = Buffer.alloc(w * h * 3, 255);
  let bx0 = w, by0 = h, bx1 = 0, by1 = 0;
  for (let y = top; y < h; y++)
    for (let x = x0; x < x1; x++) {
      const i = y * w + x;
      if (garment[i]) continue;
      out.set([lift(data[i * 3]), lift(data[i * 3 + 1]), lift(data[i * 3 + 2])], i * 3);
      if (!keep(i)) continue;
      // The pair's extent, ignoring specks left at the edges of what was taken away.
      let n = 0;
      for (const d of [-1, 1, -w, w]) if (keep(i + d)) n++;
      if (n < 2) continue;
      bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x);
      by0 = Math.min(by0, y); by1 = Math.max(by1, y);
    }
  if (bx1 < bx0) throw new Error(`${c.look}/${c.file}: nothing left below the garment`);

  const cw = bx1 - bx0 + 1, ch = by1 - by0 + 1;
  const k = 3;
  const pair = await sharp(out, { raw: { width: w, height: h, channels: 3 } })
    .extract({ left: bx0, top: by0, width: cw, height: ch })
    .resize({ width: cw * k, kernel: "lanczos3" })
    .sharpen({ sigma: 0.6 })
    .png()
    .toBuffer();
  // The pair centred on white with room around it, like the photographed shoes.
  const W = Math.round(Math.max(cw * k * 1.3, ch * k * 1.7));
  const H = Math.round(W * 0.8);
  const file = pub(`/showroom/${c.look}/${c.file}.png`);
  await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } })
    .composite([{ input: pair, left: Math.round((W - cw * k) / 2), top: Math.round((H - ch * k) / 2) }])
    .png()
    .toFile(file);
  return file;
}

for (const c of CUTS) {
  try {
    console.log(await cut(c));
  } catch (e) {
    console.error(String(e));
  }
}
