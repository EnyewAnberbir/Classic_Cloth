// The shoes on a model photograph, cut by their outline rather than their colour.
//
// Shoes stand on a white studio floor with soft shadows, under trousers or bare
// legs. Matching the shoe's colour picks up its shadow (dark shoes) and misses
// its highlights (white shoes). So the shoe is what is left when three things
// are taken away, each flooded in and stopped by the shoe's outline:
//   • the floor: pale, colourless and smooth, shadows included;
//   • whatever hangs above: trousers or a hem by colour, or everything above
//     a measured hem row where shoe and cloth are one tone;
//   • bare skin, where it is nearer the wearer's skin than the shoe's colour.

export type Lab = [number, number, number];
export type ShoeImg = { w: number; h: number; lab: Float32Array };

export type ShoeTune = {
  /** Left and right edge of the wearer's feet, as fractions of the width. */
  x?: [number, number];
  /** Where the cloth above ends, in rows of the 1024-high photograph: one row, or one per foot. */
  hem?: number | [left: number, right: number];
  /** A hem that is not level (cloth drooping over the shoe): [x fraction, row] points, joined by straight lines. */
  hemLine?: [x: number, row: number][];
  /** Outline strength (Lab L per pixel) that stops the floor and cloth floods. */
  edge?: number;
  /**
   * Follow a white shoe's soft floor shadow downhill from the floor, across edges
   * fainter than this. Off unless set: on some photographs the descent runs into a lit toe.
   */
  shadowEdge?: number;
  /**
   * Rough outlines of the shoes, [x fraction, row] points: everything outside is floor.
   * For white shoes whose shadow meets them without an edge: the outline is the shoe's edge.
   */
  outline?: [x: number, row: number][][];
  /** Floor shadow is at most this colourful (Lab chroma). */
  floorChroma?: number;
  /** Where the shoes may begin, in rows of the 1024-high photograph (knee-high boots begin high). */
  top?: number;
  /** Pixels by which the outline is thickened, to close gaps in a faint one (white on white). */
  close?: number;
  /** Fine straps (sandals): no clean-up that would erase them. */
  thin?: true;
  /**
   * How much nearer the wearer's skin than the shoe's colour a pixel must be to be
   * skin (default 1.6). Nude shoes on bare legs need 1: nothing else tells them apart.
   */
  skinMargin?: number;
  /** Black straps on bare feet: the shoe is whatever off the floor is darker than this (Lab L). */
  darkBelow?: number;
};

const at = (img: ShoeImg, i: number): Lab => [img.lab[i * 3], img.lab[i * 3 + 1], img.lab[i * 3 + 2]];
const dist = (p: Lab, q: Lab, kL = 0.45) => Math.hypot((p[0] - q[0]) * kL, p[1] - q[1], p[2] - q[2]);
const chroma = (p: Lab) => Math.hypot(p[1], p[2]);

function flood(w: number, h: number, seeds: number[], ok: (i: number) => boolean) {
  const hit = new Uint8Array(w * h);
  const stack = seeds.filter((i) => ok(i));
  for (const i of stack) hit[i] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (n < 0 || n >= w * h || hit[n] || !ok(n)) continue;
      hit[n] = 1;
      stack.push(n);
    }
  }
  return hit;
}

function components(m: Uint8Array, w: number, h: number, min: number) {
  const seen = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || seen[s]) continue;
    const comp = [s];
    seen[s] = 1;
    for (let k = 0; k < comp.length; k++) {
      const i = comp[k], x = i % w;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || !m[n] || seen[n]) continue;
        seen[n] = 1;
        comp.push(n);
      }
    }
    if (comp.length >= min) for (const i of comp) out[i] = 1;
  }
  return out;
}

/** The components at least `frac` the size of the largest. */
function keepLarge(m: Uint8Array, w: number, h: number, frac: number) {
  const seen = new Uint8Array(w * h), comps: number[][] = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || seen[s]) continue;
    const comp = [s];
    seen[s] = 1;
    for (let k = 0; k < comp.length; k++) {
      const i = comp[k], x = i % w;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || !m[n] || seen[n]) continue;
        seen[n] = 1;
        comp.push(n);
      }
    }
    comps.push(comp);
  }
  const big = Math.max(0, ...comps.map((c) => c.length));
  const out = new Uint8Array(w * h);
  for (const c of comps) if (c.length >= big * frac) for (const i of c) out[i] = 1;
  return out;
}

/** Grows (r > 0) or shrinks (r < 0) a mask by |r| pixels, square neighbourhood. */
function morph(m: Uint8Array, w: number, h: number, r: number) {
  const grow = r > 0, k = Math.abs(r);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = grow ? 0 : 1;
      for (let dy = -k; dy <= k && v !== (grow ? 1 : 0); dy++)
        for (let dx = -k; dx <= k; dx++) {
          const nx = x + dx, ny = y + dy;
          const s = nx >= 0 && ny >= 0 && nx < w && ny < h ? m[ny * w + nx] : grow ? 0 : 1;
          if (grow ? s : !s) { v = grow ? 1 : 0; break; }
        }
      out[y * w + x] = v;
    }
  return out;
}

/** Edge strength: the steepest change of lightness (and colour) around each pixel. */
function edges(img: ShoeImg) {
  const { w, h } = img;
  const g = new Float32Array(w * h);
  // A light blur first, so the floor's grain is not an edge.
  const L = new Float32Array(w * h), A = new Float32Array(w * h), B = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let l = 0, a = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = (ny * w + nx) * 3;
          l += img.lab[j]; a += img.lab[j + 1]; b += img.lab[j + 2]; n++;
        }
      L[y * w + x] = l / n; A[y * w + x] = a / n; B[y * w + x] = b / n;
    }
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const d = (c: Float32Array) => {
        const gx = c[i - w + 1] + 2 * c[i + 1] + c[i + w + 1] - c[i - w - 1] - 2 * c[i - 1] - c[i + w - 1];
        const gy = c[i + w - 1] + 2 * c[i + w] + c[i + w + 1] - c[i - w - 1] - 2 * c[i - w] - c[i - w + 1];
        return Math.hypot(gx, gy) / 4;
      };
      g[i] = Math.max(d(L), 0.7 * Math.hypot(d(A), d(B)));
    }
  return g;
}

export type ShoeArgs = {
  img: ShoeImg;
  /** The shoe's colour in its product photograph. */
  seed: Lab;
  /** The wearer's skin, if a face was found. */
  skin: Lab | null;
  /** The wearer's half of a couple photograph. */
  side: "left" | "right" | null;
  tune: ShoeTune;
};

/**
 * The shoes as a mask the size of the photograph: `silhouette` is the whole
 * pair, `core` the part in the shoe's own colour (no soles of another colour,
 * no metal), which is what gets repainted.
 */
export function shoeMask({ img, seed, skin, side, tune }: ShoeArgs) {
  const { w, h } = img;
  const grad = edges(img);
  // White and cream shoes meet the white floor in a faint outline: look for a fainter edge, and close its gaps.
  const paleShoe = seed[0] > 75;
  const EDGE = tune.edge ?? (paleShoe ? 1.6 : 3);
  const CLOSE = tune.close ?? (paleShoe ? 2 : 1);
  const barrier = morph(Uint8Array.from(grad, (g) => (g > EDGE ? 1 : 0)), w, h, CLOSE);

  // Where to look: the bottom of the frame, on the wearer's side.
  const top = Math.round(tune.top !== undefined ? (tune.top / 1024) * h : h * 0.8);
  const zone = { x0: 0, x1: w, y0: top, y1: h };
  const floorish = (p: Lab) => p[0] > 93 && chroma(p) < 5;
  if (tune.x) [zone.x0, zone.x1] = [Math.round(tune.x[0] * w), Math.round(tune.x[1] * w)];
  else if (side) {
    // Either side of the widest empty gap near the middle.
    const used = Array.from({ length: w }, (_, x) => {
      for (let y = top; y < h; y++) if (!floorish(at(img, y * w + x))) return true;
      return false;
    });
    let gap = { a: w / 2, b: w / 2 };
    for (let x = Math.round(w * 0.3); x < w * 0.7; x++) {
      if (used[x]) continue;
      let e = x;
      while (e < w && !used[e]) e++;
      if (e - x > gap.b - gap.a) gap = { a: x, b: e };
      x = e;
    }
    [zone.x0, zone.x1] = side === "left" ? [0, Math.ceil(gap.a)] : [Math.floor(gap.b), w];
  }
  const inZone = (i: number) => {
    const x = i % w, y = (i / w) | 0;
    return x >= zone.x0 && x < zone.x1 && y >= zone.y0 && y < zone.y1;
  };

  // The floor: from the zone's sides and bottom (the top is cloth), through pale
  // colourless pixels, never across an outline.
  const FC = tune.floorChroma ?? 7;
  const edgeSeeds: number[] = [];
  for (let x = zone.x0; x < zone.x1; x++) edgeSeeds.push((h - 1) * w + x);
  for (let y = zone.y0; y < h; y++) edgeSeeds.push(y * w + zone.x0, y * w + zone.x1 - 1);
  // From the top only where it is plainly floor: the gap between the legs.
  for (let x = zone.x0; x < zone.x1; x++) if (floorish(at(img, zone.y0 * w + x))) edgeSeeds.push(zone.y0 * w + x);
  const floor = flood(w, h, edgeSeeds, (i) => {
    if (!inZone(i)) return false;
    // A white shoe is as white as the floor: only its outline keeps the floor out.
    const p = at(img, i);
    return !barrier[i] && p[0] > 45 && chroma(p) < FC;
  });
  // A soft shadow fades in without a hard edge, but its falloff trips the faint
  // outline a white shoe needs. Follow it downhill from the floor instead: through
  // colourless pixels that only darken, never across a strong edge. A lit white
  // shoe is brighter than the shadow it casts, so the descent stops at it.
  if (tune.shadowEdge !== undefined) {
    const SHADOW_EDGE = tune.shadowEdge;
    const stack: number[] = [];
    for (let i = 0; i < w * h; i++) if (floor[i]) stack.push(i);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w, Li = img.lab[i * 3];
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || floor[n] || !inZone(n)) continue;
        const p = at(img, n);
        if (p[0] > Li + 0.3 || p[0] < 45 || chroma(p) > 5 || grad[n] > SHADOW_EDGE) continue;
        floor[n] = 1;
        stack.push(n);
      }
    }
  }

  let outlined: Uint8Array | null = null;
  if (tune.outline) {
    const polys = tune.outline.map((pts) => pts.map(([fx, row]) => [fx * w, (row / 1024) * h]));
    const inside = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (!inZone(i)) continue;
      const x = (i % w) + 0.5, y = ((i / w) | 0) + 0.5;
      for (const p of polys) {
        let c = false;
        for (let a = 0, b = p.length - 1; a < p.length; b = a++)
          if (p[a][1] > y !== p[b][1] > y && x < ((p[b][0] - p[a][0]) * (y - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]) c = !c;
        if (c) { inside[i] = 1; break; }
      }
    }
    // The drawn outline decides alone: inside it, the floor finds its way into a lit toe.
    const near = morph(inside, w, h, 1);
    outlined = near;
  }

  // Whatever hangs above the shoes.
  const hemRow = (x: number) => {
    if (tune.hemLine) {
      const pts = tune.hemLine, fx = x / w;
      let k = 0;
      while (k < pts.length - 2 && pts[k + 1][0] < fx) k++;
      const [[xa, ya], [xb, yb]] = [pts[k], pts[k + 1]];
      const t = Math.max(0, Math.min(1, (fx - xa) / Math.max(1e-6, xb - xa)));
      return Math.round(((ya + (yb - ya) * t) / 1024) * h);
    }
    if (tune.hem === undefined) return -1;
    const [l, r] = typeof tune.hem === "number" ? [tune.hem, tune.hem] : tune.hem;
    return Math.round(((x < (zone.x0 + zone.x1) / 2 ? l : r) / 1024) * h);
  };
  const band: Lab[] = [];
  for (let y = top - 24; y < top; y += 2)
    for (let x = zone.x0; x < zone.x1; x += 2) {
      const p = at(img, y * w + x);
      if (!floorish(p)) band.push(p);
    }
  // Tan and brown leather is near skin in colour: skin must be plainly nearer.
  const SM = tune.skinMargin ?? 1.6;
  const isSkin = (p: Lab) => {
    if (!skin) return false;
    const d = dist(p, skin, 0.5);
    return d < 13 && d * SM < dist(p, seed, 0.5);
  };
  const asCloth = (p: Lab) => dist(p, seed, 0.6) > 7 && band.some((q) => dist(p, q, 0.6) < 7);
  const topSeeds: number[] = [];
  for (let x = zone.x0; x < zone.x1; x++) topSeeds.push(zone.y0 * w + x);
  const hung = flood(w, h, topSeeds, (i) => {
    if (!inZone(i) || floor[i]) return false;
    const x = i % w, y = (i / w) | 0;
    const hr = hemRow(x);
    const p = at(img, i);
    // Above a measured hem everything is cloth; below it only bare skin (the shoe
    // shines in the cloth's own tones). Without a hem, woven cloth, full of small
    // edges, is followed by colour alone.
    if (hr >= 0) return y < hr || isSkin(p);
    return isSkin(p) || asCloth(p);
  });
  // After the cloth, which comes down across the floor the outline marks.
  if (outlined) for (let i = 0; i < w * h; i++) if (inZone(i)) floor[i] = outlined[i] ? 0 : 1;

  if (tune.darkBelow !== undefined) {
    const dark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) if (inZone(i) && !floor[i] && img.lab[i * 3] < tune.darkBelow) dark[i] = 1;
    const kept = components(dark, w, h, 12);
    return { silhouette: kept, core: kept, zone, layers: { barrier, floor, hung } };
  }

  // The pair: what is left, without specks and with its holes (laces, eyelets) filled.
  let m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (inZone(i) && !floor[i] && !hung[i]) m[i] = 1;
  if (!tune.thin) m = morph(morph(m, w, h, -1), w, h, 1);
  m = components(m, w, h, Math.round((w * h) / (tune.thin ? 20000 : 4000)));
  const holes = components(Uint8Array.from(m, (v) => (v ? 0 : 1)), w, h, Math.round((w * h) / 800));
  for (let i = 0; i < w * h; i++) if (!m[i] && !holes[i] && inZone(i) && !hung[i]) m[i] = 1;

  // The shoe's own colour within the pair, by hue more than lightness, so shading and shine stay in.
  const pts: Lab[] = [];
  for (let i = 0; i < w * h; i++) if (m[i]) pts.push(at(img, i));
  const ref = pts.length ? nearestCluster(pts, seed) : seed;
  const core = new Uint8Array(w * h);
  const pale = ref[0] > 70;
  // The outline test reaches a pixel or two onto the floor. A dark shoe is told from
  // the floor by lightness below; a pale one only by drawing its edge back in.
  if (pale && !tune.thin) m = morph(m, w, h, -(CLOSE + 1));
  for (let i = 0; i < w * h; i++) {
    if (!m[i]) continue;
    const p = at(img, i);
    // A pale shoe shades down to grey; a dark one shines up to grey: both stay the shoe.
    const ok = pale ? chroma(p) < chroma(ref) + 14 && p[0] > 35 : dist(p, ref, 0.1) < 30 && p[0] < 80;
    if (ok) core[i] = 1;
  }
  let coreClean = components(core, w, h, Math.round((w * h) / (tune.thin ? 30000 : 6000)));
  // Specks of the shoe's colour on a leg or a hem are not a shoe: keep pieces of a shoe's size.
  if (!tune.thin) coreClean = keepLarge(coreClean, w, h, 0.1);
  // Small gaps the colour test leaves inside the shoe are the shoe.
  const gaps = components(Uint8Array.from(coreClean, (v, i) => (v || !m[i] ? 0 : 1)), w, h, Math.round((w * h) / 3000));
  for (let i = 0; i < w * h; i++) if (m[i] && !coreClean[i] && !gaps[i]) coreClean[i] = 1;
  return { silhouette: m, core: coreClean, zone, layers: { barrier, floor, hung } };
}

/** Of three colour clusters in the pair, the one nearest the product photograph's colour. */
function nearestCluster(pts: Lab[], seed: Lab): Lab {
  const sorted = [...pts].sort((a, b) => a[0] - b[0]);
  let c: Lab[] = [0.15, 0.5, 0.85].map((q) => sorted[Math.floor(pts.length * q)]);
  const count = [0, 0, 0];
  for (let it = 0; it < 10; it++) {
    const sum = c.map(() => [0, 0, 0]);
    count.fill(0);
    for (const p of pts) {
      let b = 0;
      for (let k = 1; k < 3; k++) if (dist(p, c[k], 1) < dist(p, c[b], 1)) b = k;
      count[b]++;
      for (let d = 0; d < 3; d++) sum[b][d] += p[d];
    }
    c = c.map((old, k) => (count[k] ? (sum[k].map((v) => v / count[k]) as Lab) : old));
  }
  // Large clusters near the seed: the shoe's leather, not a thin sole.
  let best = 0, score = Infinity;
  c.forEach((q, k) => {
    if (count[k] < pts.length * 0.15) return;
    const s = dist(q, seed, 0.5);
    if (s < score) { score = s; best = k; }
  });
  return c[best];
}
