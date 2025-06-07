import type { Silhouette } from "@/lib/types";
import { BrandName } from "@/components/settings/brand-name";

/**
 * Original, hand-drawn garment illustrations used until real product photos
 * are uploaded. Every silhouette is drawn on a 400×500 canvas.
 */
const shapes: Record<Silhouette, { body: string; details: string[] }> = {
  tee: {
    body: "M150 92 Q200 124 250 92 L322 118 L362 196 L310 216 L290 186 L292 424 L108 424 L110 186 L90 216 L38 196 L78 118 Z",
    details: ["M150 92 Q200 140 250 92", "M110 186 L110 186", "M120 410 L280 410"],
  },
  knit: {
    body: "M150 92 Q200 126 250 92 L316 112 Q346 130 352 172 L366 382 L324 388 L300 204 L296 424 L104 424 L100 204 L76 388 L34 382 L48 172 Q54 130 84 112 Z",
    details: [
      "M150 92 Q200 140 250 92",
      "M104 404 L296 404",
      "M38 366 L76 370",
      "M362 366 L324 370",
      "M150 160 L150 400",
      "M200 170 L200 400",
      "M250 160 L250 400",
    ],
  },
  hoodie: {
    body: "M150 92 Q144 36 200 30 Q256 36 250 92 L316 112 Q346 130 352 172 L366 382 L324 388 L300 204 L296 424 L104 424 L100 204 L76 388 L34 382 L48 172 Q54 130 84 112 Z",
    details: [
      "M162 92 Q200 136 238 92 Q236 52 200 48 Q164 52 162 92",
      "M186 120 L182 186",
      "M214 120 L218 186",
      "M140 300 L260 300 L272 380 L128 380 Z",
      "M104 404 L296 404",
    ],
  },
  jacket: {
    body: "M152 86 L200 112 L248 86 L318 108 Q348 126 354 170 L368 372 L326 380 L302 206 L300 410 L100 410 L98 206 L74 380 L32 372 L46 170 Q52 126 82 108 Z",
    details: [
      "M200 112 L200 410",
      "M152 86 L172 150 L200 112",
      "M248 86 L228 150 L200 112",
      "M100 388 L300 388",
      "M124 290 L172 290",
      "M228 290 L276 290",
    ],
  },
  coat: {
    body: "M152 70 L200 104 L248 70 L318 94 Q350 114 356 160 L370 380 L328 388 L306 200 L318 470 L82 470 L94 200 L72 388 L30 380 L44 160 Q50 114 82 94 Z",
    details: [
      "M200 104 L214 470",
      "M152 70 L176 168 L200 104",
      "M248 70 L224 168 L200 104",
      "M98 300 L302 300",
      "M150 300 L146 360",
      "M250 300 L254 360",
    ],
  },
  shirt: {
    body: "M156 88 L200 104 L244 88 L314 110 Q344 128 350 170 L362 372 L322 378 L300 206 L298 424 L102 424 L100 206 L78 378 L38 372 L50 170 Q56 128 86 110 Z",
    details: [
      "M200 104 L200 424",
      "M156 88 L176 132 L200 104 L224 132 L244 88",
      "M122 170 L162 170 L162 206 L122 206 Z",
      "M238 170 L278 170 L278 206 L238 206 Z",
    ],
  },
  pants: {
    body: "M128 56 L272 56 L296 462 L218 462 L200 176 L182 462 L104 462 Z",
    details: [
      "M128 84 L272 84",
      "M200 84 L200 176",
      "M150 96 Q168 130 140 150",
      "M250 96 Q232 130 260 150",
      "M146 200 L130 450",
      "M254 200 L270 450",
    ],
  },
  dress: {
    body: "M166 56 L178 56 Q200 96 222 56 L234 56 L246 146 Q252 170 240 196 L324 462 L76 462 L160 196 Q148 170 154 146 Z",
    details: [
      "M160 196 Q200 214 240 196",
      "M120 400 Q160 420 200 400 Q240 420 280 400",
      "M184 230 L160 450",
      "M216 230 L240 450",
    ],
  },
  tie: {
    body: "M176 52 L224 52 L214 104 L246 400 L200 452 L154 400 L186 104 Z",
    details: ["M186 104 L214 104", "M200 120 L200 430"],
  },
  watch: {
    body: "M168 40 L232 40 L228 160 Q300 186 300 250 Q300 314 228 340 L232 460 L168 460 L172 340 Q100 314 100 250 Q100 186 172 160 Z",
    details: ["M200 250 L200 200", "M200 250 L236 268", "M136 250 A64 64 0 1 1 264 250 A64 64 0 1 1 136 250"],
  },
  shoes: {
    body: "M60 300 Q64 250 120 246 L196 240 Q232 238 262 262 L318 300 Q352 318 350 346 L348 372 L60 372 Z",
    details: ["M60 352 L348 352", "M150 246 Q170 284 206 280", "M262 262 L250 300"],
  },
  bag: {
    body: "M86 200 L314 200 L338 430 L62 430 Z",
    details: ["M140 200 Q140 108 200 108 Q260 108 260 200", "M80 250 L320 250", "M188 250 L212 250 L212 276 L188 276 Z"],
  },
  jewellery: {
    body: "M140 160 Q96 220 112 300 Q128 370 160 380 Q186 384 182 330 Q172 250 196 176 Z",
    details: ["M150 150 A12 12 0 1 1 174 150", "M262 160 Q306 220 290 300 Q274 370 242 380 Q216 384 220 330 Q230 250 206 176 Z"],
  },
  skirt: {
    body: "M138 110 L262 110 L324 428 L76 428 Z",
    details: [
      "M138 132 L262 132",
      "M160 132 L120 428",
      "M184 132 L170 428",
      "M216 132 L230 428",
      "M240 132 L280 428",
    ],
  },
};

export function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum < 110;
}

function Garment({
  silhouette,
  color,
  id,
}: {
  silhouette: Silhouette;
  color: string;
  id: string;
}) {
  const s = shapes[silhouette];
  const line = isDark(color) ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.16)";
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shade(color, 28)} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={shade(color, -34)} />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="482" rx="150" ry="10" fill="rgba(0,0,0,0.12)" />
      <path d={s.body} fill={`url(#${id}-fill)`} />
      {s.details.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={line}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={i % 2 ? "6 7" : undefined}
        />
      ))}
      <text
        x="200"
        y="250"
        textAnchor="middle"
        fontSize="18"
        letterSpacing="6"
        fontWeight="700"
        fill={line}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {silhouette === "pants" || silhouette === "skirt" || silhouette === "dress" ? "" : <BrandName />}
      </text>
    </g>
  );
}

export function GarmentArt({
  silhouette,
  pairSilhouette,
  color,
  pairColor,
  className,
  idPrefix,
}: {
  silhouette: Silhouette;
  pairSilhouette?: Silhouette | null;
  color: string;
  pairColor?: string;
  className?: string;
  idPrefix: string;
}) {
  const safe = idPrefix.replace(/[^a-z0-9-]/gi, "");
  if (pairSilhouette) {
    return (
      <svg viewBox="0 0 640 500" className={className} role="img" aria-hidden>
        <g transform="translate(10 20) scale(0.92)">
          <Garment silhouette={silhouette} color={color} id={`${safe}-a`} />
        </g>
        <g transform="translate(262 20) scale(0.92)">
          <Garment
            silhouette={pairSilhouette}
            color={pairColor ?? shade(color, 40)}
            id={`${safe}-b`}
          />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 400 500" className={className} role="img" aria-hidden>
      <Garment silhouette={silhouette} color={color} id={safe} />
    </svg>
  );
}
