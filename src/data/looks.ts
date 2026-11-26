import { usdCents } from "../lib/pricing.ts";
import type { CategorySlug, ColorOption, Product, Silhouette } from "../lib/types";
import { TINTS } from "./tints.ts";

/**
 * The showroom: twenty-three photographed looks in three collections. Each
 * look is one full-length photograph of the outfit, and each of its pieces is
 * photographed on its own and sold as a catalog product, so the showroom, the
 * product pages, the bag and checkout all share the same data.
 *
 * Photographs live in public/showroom/<look id>/<file>.png.
 */

export type LookPieceRef = {
  /** Shown above the name, e.g. "Knitwear" or "Hers · Outerwear". */
  kind: string;
  productSlug: string;
  colorName: string;
  /** Photograph of this exact piece. */
  image: string;
  /** Fallback copy if the product is missing from the catalog. */
  name: string;
  priceCents: number;
  /** Where the piece sits on the model, as fractions of the photograph, for the breakaway. */
  anchor: [x: number, y: number];
  /** The photograph's file name in the look's folder, e.g. "her-coat". */
  file: string;
};

export type Look = {
  id: string;
  number: string;
  category: CategorySlug;
  name: string;
  /** The colour story, e.g. "Taupe". */
  tone: string;
  mood: string;
  /** Full-length photograph of the outfit. */
  model: string;
  /** Intrinsic size of the photograph. */
  width: number;
  height: number;
  pieces: LookPieceRef[];
};

export type ShowroomPiece = LookPieceRef & {
  id: string;
  product: Product | null;
  color: ColorOption | null;
};
export type ShowroomLook = Omit<Look, "pieces"> & { pieces: ShowroomPiece[] };

export type Room = { slug: CategorySlug; name: string; line: string };

/** Fallback rooms, used when the collections cannot be read from the database. */
export const COLLECTIONS: Room[] = [
  { slug: "men", name: "Men", line: "Tailoring, softened." },
  { slug: "women", name: "Women", line: "Fluid lines, quiet strength." },
  { slug: "couple", name: "Couples", line: "Two wardrobes, one story." },
];

/* ───────────────────────── helpers ───────────────────────── */

type SeedProduct = Omit<Product, "id" | "images"> & { images?: string[] };
type Wearer = "his" | "her";

const at = (look: string, file: string) => `/showroom/${look}/${file}.png`;
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * A colourway made by recolouring the photograph of `file` in `look`. The
 * image is written by scripts/generate-colors.mts, which reads this path to
 * find its source photograph and the colour to make.
 */
export const recolored = (look: string, file: string, name: string, hex: string): ColorOption => ({
  name,
  hex,
  image: `/showroom/${look}/colors/${file}-${slugify(name)}.webp`,
});

type Swatch = [name: string, hex: string];
const BLACK: Swatch = ["Black", "#151515"];
const IVORY: Swatch = ["Ivory", "#ece6d8"];
const NAVY: Swatch = ["Navy", "#1b2238"];
const CAMEL: Swatch = ["Camel", "#b4844f"];
const CHARCOAL: Swatch = ["Charcoal", "#38383b"];
const BURGUNDY: Swatch = ["Burgundy", "#5a1a26"];
const OLIVE: Swatch = ["Olive", "#4f5332"];
const STONE: Swatch = ["Stone", "#d6cdb8"];

/** Colourways each kind of piece is offered in, in order of preference. */
const PALETTE: Record<Silhouette, Swatch[]> = {
  knit: [BLACK, IVORY, CAMEL, NAVY, CHARCOAL, BURGUNDY, ["Forest", "#1f3d2c"]],
  tee: [BLACK, IVORY, NAVY, STONE],
  hoodie: [BLACK, IVORY, NAVY, STONE],
  shirt: [["White", "#f6f6f3"], ["Sky", "#c9d8ea"], BLACK, ["Sage", "#a9b596"], NAVY, ["Ecru", "#ece5d6"], CHARCOAL, BURGUNDY],
  jacket: [BLACK, NAVY, CAMEL, CHARCOAL, OLIVE, IVORY],
  coat: [BLACK, CAMEL, NAVY, CHARCOAL, OLIVE, IVORY],
  pants: [BLACK, NAVY, STONE, CAMEL, CHARCOAL, IVORY, OLIVE, ["Grey", "#8a8b8e"]],
  skirt: [BLACK, IVORY, NAVY, BURGUNDY, ["Sage", "#a9b596"]],
  dress: [BLACK, NAVY, BURGUNDY, IVORY, ["Sage", "#a9b596"]],
  tie: [["Onyx Dot", "#151515"], ["Midnight Dot", "#1d2440"], ["Burgundy Dot", "#5a1a26"], ["Forest Dot", "#1f3d2c"]],
  shoes: [BLACK, ["Tan", "#9a5a2e"], ["White", "#f2f2ef"], ["Espresso", "#3a2219"], ["Burgundy", "#5a1a26"], ["Grey", "#8a8b8e"]],
  bag: [BLACK, ["Tan", "#b07a4a"], ["Cream", "#efe7d6"], BURGUNDY, ["Grey", "#8c8c8a"]],
  watch: [["Gold", "#c9a25a"], ["Gunmetal", "#4a4b4e"], ["Rose Gold", "#c98f78"], ["Steel", "#c8c9c7"], ["Black", "#1a1a1a"]],
  jewellery: [["Silver", "#c8c9c7"], ["Black", "#1a1a1a"], ["Pearl", "#efece4"], ["Rose Gold", "#c98f78"], ["Gold", "#c9a25a"]],
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const apart = (a: string, b: string, by = 40) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) > by;

/** Three more colourways for a piece, each clearly unlike the one it was photographed in and unlike each other. */
function alternates(s: Silhouette, worn: Swatch): Swatch[] {
  const out: Swatch[] = [];
  for (const c of PALETTE[s]) {
    if (out.length === 3) break;
    if (c[0] === worn[0] || !apart(c[1], worn[1]) || out.some((o) => !apart(o[1], c[1], 30))) continue;
    out.push(c);
  }
  return out;
}

const KIND: Record<Silhouette, string> = {
  tee: "Jersey",
  hoodie: "Jersey",
  jacket: "Outerwear",
  coat: "Outerwear",
  shirt: "Shirting",
  knit: "Knitwear",
  pants: "Tailoring",
  dress: "Dresses",
  skirt: "Skirts",
  tie: "Neckwear",
  watch: "Timepiece",
  shoes: "Footwear",
  bag: "Leather goods",
  jewellery: "Jewellery",
};

const SIZES = {
  his: ["XS", "S", "M", "L", "XL", "XXL"],
  her: ["XS", "S", "M", "L", "XL"],
  waist: ["28", "30", "32", "34", "36", "38"],
  hisShoes: ["40", "41", "42", "43", "44", "45", "46"],
  herShoes: ["36", "37", "38", "39", "40", "41"],
  one: ["One size"],
};

function sizesFor(s: Silhouette, who: Wearer) {
  if (s === "bag" || s === "watch" || s === "jewellery" || s === "tie") return SIZES.one;
  if (s === "shoes") return who === "his" ? SIZES.hisShoes : SIZES.herShoes;
  if (s === "pants" && who === "his") return SIZES.waist;
  return SIZES[who];
}

/** Where a piece sits on a single figure, as fractions of the photograph. */
function anchorFor(s: Silhouette, file: string): [number, number] {
  const y: Record<Silhouette, number> = {
    tee: 0.3, hoodie: 0.3, jacket: 0.32, coat: 0.4, shirt: 0.28, knit: 0.3, tie: 0.2, watch: 0.46,
    pants: 0.66, skirt: 0.56, dress: 0.42, shoes: 0.95, bag: 0.5, jewellery: 0.1,
  };
  const x = s === "bag" ? 0.3 : s === "watch" ? 0.66 : s === "jewellery" ? 0.42 : 0.5;
  return [x, /jeans|trousers/.test(file) ? 0.66 : y[s]];
}

type PieceSpec = {
  file: string;
  name: string;
  silhouette: Silhouette;
  color: [name: string, hex: string];
  price: number;
  materials: string;
  description: string;
};

/**
 * A piece that is another product of the catalog, worn in one of its colourways:
 * the atelier pieces, and shoes shared between looks. `image` is its photograph
 * when that was taken for another look.
 */
type AtelierRef = { file: string; slug: string; color: string; name: string; price: number; silhouette: Silhouette; image?: string };

const products: SeedProduct[] = [];

function look(
  meta: Omit<Look, "pieces" | "model" | "width" | "height"> & { width?: number },
  pieces: (PieceSpec | AtelierRef)[],
): Look {
  const couple = meta.category === "couple";
  return {
    ...meta,
    model: at(meta.id, "full-outfit"),
    width: meta.width ?? 520,
    height: 1024,
    pieces: pieces.map((p, i) => {
      const who: Wearer = couple ? (p.file.startsWith("her-") ? "her" : "his") : meta.category === "women" ? "her" : "his";
      const [x0, ay] = anchorFor(p.silhouette, p.file);
      let ax = x0;
      // Couples stand side by side: her on the left, him on the right.
      if (couple) ax = (who === "her" ? 0.28 : 0.72) + (ax - 0.5) * 0.4;
      const kind = (couple ? (who === "her" ? "Hers · " : "His · ") : "") + KIND[p.silhouette];
      const image = "image" in p && p.image ? p.image : at(meta.id, p.file);

      if ("slug" in p) {
        return { kind, productSlug: p.slug, colorName: p.color, image, name: p.name, priceCents: p.price, anchor: [ax, ay], file: p.file };
      }
      const slug = slugify(p.name);
      products.push({
        slug,
        name: p.name,
        category: meta.category,
        description: p.description,
        priceCents: p.price,
        compareAtCents: null,
        silhouette: p.silhouette,
        pairSilhouette: null,
        colors: [
          { name: p.color[0], hex: p.color[1], image },
          ...alternates(p.silhouette, p.color).map(([name, hex]) => recolored(meta.id, p.file, name, hex)),
        ],
        sizes: sizesFor(p.silhouette, who),
        tags: [meta.category, KIND[p.silhouette].toLowerCase(), "showroom"],
        materials: p.materials,
        // The lead piece of each look.
        isFeatured: i === 0,
        isNew: true,
        images: [image],
      });
      return { kind, productSlug: slug, colorName: p.color[0], image, name: p.name, priceCents: p.price, anchor: [ax, ay], file: p.file };
    }),
  };
}

/** Shoes photographed for one look and worn in others. */
const wear =
  (slug: string, name: string, color: string, price: number, image: string) =>
  (file: string): AtelierRef => ({ file, slug, color, name, price, silhouette: "shoes", image });
const ESPRESSO_LOAFER = wear("espresso-penny-loafer", "Espresso Penny Loafer", "Espresso", 202000, at("forest-green", "loafers"));
const BLACK_PUMP = wear("black-pointed-pump", "Black Pointed Pump", "Black", 213000, at("black-satin-women", "heels"));
const WHITE_SNEAKER = wear("white-leather-sneaker", "White Leather Sneaker", "White", 143000, at("charcoal-women", "sneakers"));
const BURGUNDY_PUMP = wear(
  "nude-pointed-pump", "Nude Pointed Pump", "Burgundy", 233000,
  recolored("sage-women", "heels", "Burgundy", "#5a1a26").image!,
);

const piece = (
  file: string,
  name: string,
  silhouette: Silhouette,
  color: [string, string],
  price: number,
  materials: string,
  description: string,
): PieceSpec => ({ file, name, silhouette, color, price, materials, description });

/** The five atelier pieces, worn in each of the first three looks. */
function atelier(c: { sweater: string; trousers: string; tie: string; watch: string }): AtelierRef[] {
  return [
    { file: "sweater", slug: "atelier-cable-half-zip", color: c.sweater, name: "Cable Half-Zip Sweater", price: 136500, silhouette: "knit" },
    { file: "shirt", slug: "atelier-poplin-shirt", color: "White", name: "Spread Collar Poplin Shirt", price: 77500, silhouette: "shirt" },
    { file: "trousers", slug: "atelier-pleated-trouser", color: c.trousers, name: "Pleated Wool Trouser", price: 116000, silhouette: "pants" },
    { file: "tie", slug: "atelier-silk-tie", color: c.tie, name: "Dotted Silk Tie", price: 45000, silhouette: "tie" },
    { file: "watch", slug: "atelier-meridian-watch", color: c.watch, name: "Meridian 38 Watch", price: 423000, silhouette: "watch" },
    ESPRESSO_LOAFER("loafers"),
  ];
}

/* ───────────────────────── men ───────────────────────── */

const men: Look[] = [
  look(
    { id: "taupe", number: "01", category: "men", name: "Stone Quiet", tone: "Taupe",
      mood: "Warm taupe cable over a crisp collar, grounded in black wool and an onyx dial." },
    atelier({ sweater: "Taupe", trousers: "Black", tie: "Onyx Dot", watch: "Onyx Dial" }),
  ),
  look(
    { id: "navy", number: "02", category: "men", name: "Harbour Light", tone: "Navy",
      mood: "Deep navy knit against ivory trousers, finished with a micro-dot tie and an ivory dial." },
    atelier({ sweater: "Navy", trousers: "Ivory", tie: "Midnight Micro-Dot", watch: "Ivory Dial" }),
  ),
  look(
    { id: "burgundy", number: "03", category: "men", name: "Late Bordeaux", tone: "Burgundy",
      mood: "Burgundy cable and charcoal tailoring, sharpened by a pin-dot tie and a mesh bracelet." },
    atelier({ sweater: "Burgundy", trousers: "Charcoal", tie: "Black Pin-Dot", watch: "Silver Mesh" }),
  ),
  look(
    { id: "olive-bomber", number: "04", category: "men", name: "Field Notes", tone: "Olive",
      mood: "An olive bomber over a white tee, stone chinos and clean leather sneakers." },
    [
      piece("bomber-jacket", "Olive Nylon Bomber", "jacket", ["Olive", "#4f5a37"], 279000,
        "Matte technical nylon, quilted lining, ribbed trims",
        "A clean flight bomber with a two-way zip, ribbed collar and a utility pocket on the sleeve."),
      piece("trousers", "Stone Cotton Chino", "pants", ["Stone", "#ddd6c4"], 110000,
        "100% garment-dyed cotton twill",
        "A slim, flat-front chino in brushed twill with a slight taper and a clean hem."),
      piece("sneakers", "Court Leather Sneaker", "shoes", ["White", "#f2f2ef"], 166000,
        "Full-grain calf leather, rubber cupsole",
        "A minimal low-top in smooth white calf, stitched onto a quiet rubber sole."),
      piece("watch", "Meridian 40 Steel Watch", "watch", ["Silver Dial", "#c8c9c7"], 445000,
        "Brushed stainless steel, sapphire crystal, Swiss quartz",
        "A 40 mm steel watch with a sunray silver dial and a solid three-link bracelet."),
    ],
  ),
  look(
    { id: "charcoal-overcoat", number: "05", category: "men", name: "Night Walk", tone: "Charcoal",
      mood: "A long charcoal overcoat over a black roll neck, slim wool trousers and Chelsea boots." },
    [
      piece("overcoat", "Charcoal Wool Overcoat", "coat", ["Charcoal", "#3a3a3b"], 540000,
        "90% virgin wool, 10% cashmere, fully lined",
        "A single-breasted overcoat that falls below the knee, with notch lapels and a clean back vent."),
      piece("turtleneck", "Merino Roll Neck", "knit", ["Black", "#141414"], 108000,
        "100% extra-fine merino, 14-gauge",
        "A fine-gauge roll neck that sits close to the body and layers cleanly under tailoring."),
      piece("trousers", "Slim Black Wool Trouser", "pants", ["Black", "#151515"], 113000,
        "100% worsted wool, half-lined",
        "A flat-front trouser in fine worsted wool with a pressed crease and a narrow leg."),
      piece("boots", "Black Leather Chelsea Boot", "shoes", ["Black", "#111111"], 239000,
        "Polished calf leather, elastic gussets, leather sole",
        "A sleek Chelsea boot in polished calf on a Goodyear-welted leather sole."),
    ],
  ),
  look(
    { id: "linen-sand", number: "06", category: "men", name: "Riviera Noon", tone: "Sand",
      mood: "Washed linen and pleated sand trousers, tan penny loafers and a leather-strap watch." },
    [
      piece("shirt", "Washed Linen Shirt", "shirt", ["Ecru", "#ece5d6"], 118000,
        "100% European linen, garment washed",
        "A relaxed linen shirt with a soft camp-leaning collar, washed for a lived-in hand."),
      piece("trousers", "Pleated Sand Trouser", "pants", ["Sand", "#d3c3a4"], 164000,
        "Linen and cotton blend, double pleat",
        "A double-pleated trouser with a high rise and turn-ups, cut generously through the thigh."),
      piece("loafers", "Tan Penny Loafer", "shoes", ["Tan", "#9a5a2e"], 285000,
        "Hand-burnished calf leather, leather sole",
        "A classic penny loafer in burnished tan calf with a hand-sewn apron toe."),
      piece("watch", "Riviera Leather Watch", "watch", ["Ivory Dial", "#efe8da"], 433000,
        "Rose-gold-tone steel, Italian leather strap",
        "A 38 mm dress watch with an ivory dial and a cognac leather strap."),
    ],
  ),
  look(
    { id: "forest-green", number: "07", category: "men", name: "Evergreen", tone: "Forest",
      mood: "A forest-green quarter zip over a white shirt, navy trousers and dark brown loafers." },
    [
      piece("sweater", "Forest Merino Quarter-Zip", "knit", ["Forest", "#1f3d2c"], 318000,
        "100% extra-fine merino, 12-gauge",
        "A fine merino quarter zip with a stand collar and a slim, tailored body."),
      piece("shirt", "Oxford Button-Down Shirt", "shirt", ["White", "#f6f6f3"], 186000,
        "100% cotton Oxford cloth",
        "A soft Oxford shirt with a rolled button-down collar and a curved hem."),
      piece("trousers", "Navy Flannel Trouser", "pants", ["Navy", "#1c2236"], 294000,
        "100% wool flannel, half-lined",
        "A straight trouser in brushed flannel with a pressed crease and side adjusters."),
      piece("loafers", "Espresso Penny Loafer", "shoes", ["Espresso", "#3a2219"], 202000,
        "Polished calf leather, leather sole",
        "A penny loafer in deep espresso calf, polished to a soft shine."),
    ],
  ),
  look(
    { id: "navy-suit", number: "08", category: "men", name: "The Appointment", tone: "Navy",
      mood: "A navy two-piece in fine wool, an open white collar and black Oxford shoes." },
    [
      piece("suit-jacket", "Navy Wool Suit Jacket", "jacket", ["Navy", "#1b2034"], 439000,
        "Super 120s wool, half-canvassed",
        "A two-button jacket with natural shoulders, notch lapels and a half-canvas front."),
      piece("suit-trousers", "Navy Wool Suit Trouser", "pants", ["Navy", "#1b2034"], 180000,
        "Super 120s wool, half-lined",
        "The matching flat-front trouser, slim through the leg with a clean break."),
      piece("shirt", "Fine Twill Dress Shirt", "shirt", ["White", "#f8f8f6"], 91000,
        "100% two-ply cotton twill",
        "A crisp twill shirt with a semi-spread collar, worn open or with a tie."),
      piece("shoes", "Black Oxford Shoe", "shoes", ["Black", "#101010"], 290000,
        "Box calf leather, Goodyear welted",
        "A cap-toe Oxford in black box calf, closed-laced and Goodyear welted."),
    ],
  ),
  look(
    { id: "suede-black", number: "09", category: "men", name: "Afterlight", tone: "Suede",
      mood: "A tan suede jacket over black knit and black denim, with polished Chelsea boots." },
    [
      piece("jacket", "Tan Suede Zip Jacket", "jacket", ["Tan", "#a8835b"], 503000,
        "Goat suede, cupro lining",
        "A soft suede jacket with a point collar, a full zip and an easy, cropped length."),
      piece("sweater", "Black Merino Crewneck", "knit", ["Black", "#151515"], 110000,
        "100% extra-fine merino, 12-gauge",
        "A fine crewneck with ribbed trims, cut close for layering."),
      piece("jeans", "Black Slim Jean", "pants", ["Black", "#161616"], 109000,
        "Japanese stretch selvedge denim",
        "A slim, straight jean in deep black denim that keeps its colour."),
      piece("boots", "Polished Chelsea Boot", "shoes", ["Black", "#111111"], 278000,
        "Polished calf leather, rubber-studded sole",
        "A Chelsea boot in polished calf on a lightweight, grippy sole."),
    ],
  ),
];

/* ───────────────────────── women ───────────────────────── */

const women: Look[] = [
  look(
    { id: "ivory-women", number: "10", category: "women", name: "Morning Cable", tone: "Ivory",
      mood: "An ivory cable knit tucked into black trousers, horsebit loafers and a tan top-handle bag." },
    [
      piece("sweater", "Ivory Cable Crewneck", "knit", ["Ivory", "#efe9dc"], 154000,
        "Wool and cashmere blend, hand-linked",
        "A relaxed cable crewneck in a soft wool and cashmere blend, made to be tucked or worn loose."),
      piece("trousers", "Black Straight Trouser", "pants", ["Black", "#151515"], 118000,
        "Wool-blend crepe, pressed crease",
        "A high-rise straight trouser with a sharp pressed crease that falls to the ankle."),
      piece("loafers", "Horsebit Leather Loafer", "shoes", ["Black", "#121212"], 259000,
        "Calf leather, gold-tone hardware",
        "A slim black loafer with a polished horsebit and a leather sole."),
      piece("handbag", "Tan Top-Handle Bag", "bag", ["Tan", "#b07a4a"], 469000,
        "Pebbled calf leather, suede-lined",
        "A structured top-handle bag with a detachable strap and a leather tag."),
    ],
  ),
  look(
    { id: "black-satin-women", number: "11", category: "women", name: "Satin Hour", tone: "Black",
      mood: "A black satin blouse over ivory wide trousers, black pumps and a structured top-handle bag." },
    [
      piece("blouse", "Black Silk Satin Blouse", "shirt", ["Black", "#121212"], 138000,
        "100% silk charmeuse",
        "A fluid silk blouse with a soft collar and full sleeves gathered into a deep cuff."),
      piece("trousers", "Ivory Wide-Leg Trouser", "pants", ["Ivory", "#ece6d8"], 124000,
        "Wool twill, high rise",
        "A high-rise trouser that falls wide to the floor from a clean, flat front."),
      piece("heels", "Black Pointed Pump", "shoes", ["Black", "#101010"], 213000,
        "Calf leather, 90 mm heel",
        "A pointed pump in smooth black calf on a slim 90 mm heel."),
      piece("handbag", "Black Structured Top-Handle Bag", "bag", ["Black", "#121212"], 525000,
        "Box calf leather, gold-tone turn-lock",
        "A compact structured bag with a turn-lock closure and a detachable shoulder strap."),
    ],
  ),
  look(
    { id: "charcoal-women", number: "12", category: "women", name: "City Grey", tone: "Charcoal",
      mood: "An oversized charcoal blazer, grey wide trousers, white sneakers and a slouchy hobo bag." },
    [
      piece("blazer", "Oversized Charcoal Blazer", "jacket", ["Charcoal", "#36363a"], 310500,
        "Wool flannel, half-lined",
        "A relaxed single-breasted blazer with dropped shoulders and a long line."),
      piece("trousers", "Grey Pleated Wide Trouser", "pants", ["Grey", "#6d6e72"], 132500,
        "Wool flannel, double pleat",
        "A double-pleated wide trouser in soft grey flannel with a fluid fall."),
      piece("sneakers", "White Leather Sneaker", "shoes", ["White", "#f2f2ef"], 143000,
        "Nappa leather, rubber cupsole",
        "A pared-back sneaker in soft white nappa on a slim cupsole."),
      piece("handbag", "Grey Leather Hobo Bag", "bag", ["Grey", "#8c8c8a"], 414000,
        "Soft grained leather, magnetic closure",
        "A slouchy crescent hobo in grained grey leather, worn on the shoulder."),
    ],
  ),
  look(
    { id: "camel-trench-women", number: "13", category: "women", name: "Long Weekend", tone: "Camel",
      mood: "A belted camel trench over dark denim, brown ankle boots and a domed leather bag." },
    [
      piece("trench-coat", "Camel Belted Trench", "coat", ["Camel", "#b88a57"], 379500,
        "Water-repellent cotton gabardine",
        "A double-breasted trench with storm flaps, a belted waist and a full length."),
      piece("jeans", "Indigo Straight Jean", "pants", ["Indigo", "#1f2a44"], 74500,
        "Rigid cotton denim",
        "A high-rise straight jean in a deep rinse, cut to sit just above the ankle."),
      piece("boots", "Brown Leather Ankle Boot", "shoes", ["Brown", "#5a3420"], 202000,
        "Calf leather, 60 mm block heel",
        "An ankle boot in rich brown calf with a side zip and a steady block heel."),
      piece("handbag", "Brown Domed Bag", "bag", ["Brown", "#5c3522"], 344000,
        "Saffiano leather, gold-tone hardware",
        "A domed top-handle bag with a zip closure and an adjustable strap."),
    ],
  ),
  look(
    { id: "burgundy-women", number: "14", category: "women", name: "Bordeaux Rib", tone: "Burgundy",
      mood: "A burgundy rib roll neck, a full black midi skirt, knee-high boots and an envelope clutch." },
    [
      piece("turtleneck", "Burgundy Rib Roll Neck", "knit", ["Burgundy", "#5a1a26"], 142000,
        "Merino and cashmere blend, fine rib",
        "A fitted roll neck in a fine rib that holds its shape through the day."),
      piece("skirt", "Black Wool Midi Skirt", "skirt", ["Black", "#131313"], 170000,
        "Wool crepe, fully lined",
        "A full, circle-cut midi skirt with a high waist and a soft, swinging hem."),
      piece("boots", "Black Knee-High Boot", "shoes", ["Black", "#101010"], 402000,
        "Nappa leather, 85 mm heel",
        "A sleek knee-high boot in soft nappa on a slender heel."),
      piece("clutch", "Black Envelope Clutch", "bag", ["Black", "#111111"], 286000,
        "Smooth calf leather",
        "A slim envelope clutch with a magnetic flap, sized for the essentials."),
    ],
  ),
  look(
    { id: "sage-women", number: "15", category: "women", name: "Sage Garden", tone: "Sage",
      mood: "A sage silk blouse over an ivory pleated skirt, nude pumps and a small cream bag." },
    [
      piece("blouse", "Sage Silk Blouse", "shirt", ["Sage", "#a9b596"], 151000,
        "100% silk satin",
        "A soft silk blouse with a point collar, covered buttons and a fluid drape."),
      piece("skirt", "Ivory Pleated Midi Skirt", "skirt", ["Ivory", "#eee8da"], 141000,
        "Sunray-pleated crepe",
        "A sunray-pleated midi skirt that moves with every step."),
      piece("heels", "Nude Pointed Pump", "shoes", ["Nude", "#e0c8a8"], 233000,
        "Calf leather, 90 mm heel",
        "A pointed pump in a soft nude calf on a slim heel."),
      piece("handbag", "Cream Top-Handle Bag", "bag", ["Cream", "#efe7d6"], 475000,
        "Smooth calf leather, gold-tone clasp",
        "A small top-handle bag with a polished clasp and a removable strap."),
    ],
  ),
  look(
    { id: "navy-blazer-women", number: "16", category: "women", name: "Brass Buttons", tone: "Navy",
      mood: "A double-breasted navy blazer with brass buttons, ivory trousers, ballet flats and a cognac tote." },
    [
      piece("blazer", "Navy Double-Breasted Blazer", "jacket", ["Navy", "#1a2036"], 310500,
        "Wool barathea, brass buttons",
        "A sharp double-breasted blazer with peak lapels and engraved brass buttons."),
      piece("trousers", "Ivory Tailored Trouser", "pants", ["Ivory", "#ede7d9"], 117500,
        "Wool gabardine, pressed crease",
        "A straight, high-rise trouser in ivory gabardine with a pressed crease."),
      piece("flats", "Brown Leather Ballet Flat", "shoes", ["Brown", "#6a3d24"], 166000,
        "Soft calf leather, bow detail",
        "A classic ballet flat in brown calf, finished with a slim bow."),
      piece("handbag", "Cognac Leather Tote", "bag", ["Cognac", "#9c5a2c"], 406000,
        "Grained calf leather",
        "A roomy tote in cognac leather with rolled handles and side gussets."),
    ],
  ),
  look(
    { id: "black-evening-women", number: "17", category: "women", name: "After Dark", tone: "Black",
      mood: "A draped black midi dress, a slim envelope clutch, gold hoops and strappy sandals." },
    [
      piece("dress", "Black Draped Midi Dress", "dress", ["Black", "#111111"], 382500,
        "Matte jersey crepe, fully lined",
        "A sleeveless midi dress with a draped bodice and a column skirt."),
      piece("clutch", "Black Leather Clutch", "bag", ["Black", "#111111"], 249500,
        "Smooth calf leather",
        "A slim envelope clutch in polished black calf."),
      piece("earrings", "Gold Dome Hoop Earrings", "jewellery", ["Gold", "#c9a25a"], 135000,
        "18k gold-plated sterling silver",
        "Sculptural dome hoops with a high polish and a hinged closure."),
      piece("sandals", "Black Strappy Sandal", "shoes", ["Black", "#101010"], 233000,
        "Calf leather, 100 mm heel",
        "A barely-there sandal with an ankle strap on a fine 100 mm heel."),
    ],
  ),
];

/* ───────────────────────── couples ───────────────────────── */

const couples: Look[] = [
  look(
    { id: "monochrome-couple", number: "18", category: "couple", name: "Black & Ivory", tone: "Monochrome", width: 592,
      mood: "Her ivory blazer and black trousers; his black roll neck and ivory trousers. A mirrored pair." },
    [
      piece("her-blazer", "Ivory Tailored Blazer", "jacket", ["Ivory", "#ece6d8"], 413500,
        "Wool crepe, half-lined",
        "A single-button blazer with a nipped waist and soft shoulders."),
      piece("her-trousers", "Black Wide Trouser", "pants", ["Black", "#131313"], 169500,
        "Wool crepe, high rise",
        "A high-rise trouser that falls wide from the hip."),
      BLACK_PUMP("her-heels"),
      piece("his-turtleneck", "Black Cashmere Roll Neck", "knit", ["Black", "#141414"], 239000,
        "100% cashmere, 12-gauge",
        "A cashmere roll neck with a relaxed collar and ribbed trims."),
      piece("his-trousers", "Ivory Wool Trouser", "pants", ["Ivory", "#ece6d8"], 170000,
        "Wool gabardine, half-lined",
        "A straight ivory trouser with a pressed crease and a clean hem."),
      piece("his-loafers", "Black Penny Loafer", "shoes", ["Black", "#121212"], 295000,
        "Polished calf leather, leather sole",
        "A classic penny loafer in polished black calf with a moccasin toe."),
    ],
  ),
  look(
    { id: "camel-couple", number: "19", category: "couple", name: "Camel Season", tone: "Camel", width: 628,
      mood: "Two camel coats: her belted wrap over a cream skirt, his overcoat over a cream knit." },
    [
      piece("her-coat", "Camel Belted Wrap Coat", "coat", ["Camel", "#b4844f"], 433000,
        "Double-faced wool and cashmere",
        "A wrap coat with a shawl collar and a tie belt, finished by hand."),
      piece("her-skirt", "Cream A-Line Midi Skirt", "skirt", ["Cream", "#ede4d0"], 105000,
        "Wool blend, fully lined",
        "A soft A-line midi skirt with a high waist and an easy movement."),
      piece("her-boots", "Ivory Heeled Boot", "shoes", ["Ivory", "#ece6d8"], 235000,
        "Smooth calf leather, block heel",
        "A mid-calf boot in ivory calf with a pointed toe and a sculpted block heel."),
      piece("his-coat", "Camel Wool Overcoat", "coat", ["Camel", "#b4844f"], 454000,
        "90% wool, 10% cashmere, fully lined",
        "A single-breasted overcoat with notch lapels and a knee length."),
      piece("his-sweater", "Cream Crewneck Sweater", "knit", ["Cream", "#ece4d2"], 97000,
        "Merino and alpaca blend",
        "A soft crewneck with a brushed finish and a relaxed fit."),
      piece("his-shoes", "Espresso Leather Derby", "shoes", ["Espresso", "#2e1d16"], 176000,
        "Polished calf leather, Goodyear-welted sole",
        "A plain-toe derby in deep espresso calf with open lacing."),
    ],
  ),
  look(
    { id: "navy-summer-couple", number: "20", category: "couple", name: "Summer Navy", tone: "Navy", width: 580,
      mood: "Her navy midi dress and white flats; his white linen shirt and navy trousers." },
    [
      piece("her-dress", "Navy Sleeveless Midi Dress", "dress", ["Navy", "#1b2238"], 503500,
        "Cotton poplin, fully lined",
        "A sleeveless midi dress with a fitted bodice and a full, pleated skirt."),
      piece("her-flats", "White Leather Ballet Flat", "shoes", ["White", "#f1efe9"], 331000,
        "Soft calf leather",
        "A soft ballet flat in white calf with a gentle almond toe."),
      piece("his-shirt", "White Linen Shirt", "shirt", ["White", "#f5f4ef"], 167500,
        "100% European linen",
        "A crisp linen shirt with a spread collar, worn open at the neck."),
      piece("his-trousers", "Navy Cotton Trouser", "pants", ["Navy", "#1b2238"], 198000,
        "Cotton twill, flat front",
        "A slim navy trouser in a light cotton twill for warm days."),
      piece("his-loafers", "White Leather Slip-On", "shoes", ["White", "#f2f1ec"], 300000,
        "Soft calf leather, rubber sole",
        "A clean slip-on in white calf with an apron toe and a light sole."),
    ],
  ),
  look(
    { id: "olive-sand-couple", number: "21", category: "couple", name: "Olive & Sand", tone: "Olive", width: 592,
      mood: "Her olive cardigan and sand pleated trousers; his olive overshirt and sand chinos." },
    [
      piece("her-cardigan", "Olive V-Neck Cardigan", "knit", ["Olive", "#4f5332"], 267500,
        "Merino wool, 12-gauge",
        "A fine V-neck cardigan with horn buttons and ribbed trims."),
      piece("her-trousers", "Sand Pleated Trouser", "pants", ["Sand", "#d6c6a5"], 255500,
        "Cotton and linen blend, double pleat",
        "A double-pleated trouser that falls straight and wide."),
      WHITE_SNEAKER("her-sneakers"),
      piece("his-overshirt", "Olive Wool Overshirt", "shirt", ["Olive", "#4f5332"], 321000,
        "Brushed wool twill",
        "A shirt-jacket in brushed twill with two chest pockets and a boxy cut."),
      piece("his-trousers", "Sand Cotton Chino", "pants", ["Sand", "#d6c6a5"], 213000,
        "Garment-dyed cotton twill",
        "A tapered chino in soft sand twill."),
      piece("his-sneakers", "Cream Leather Sneaker", "shoes", ["Cream", "#ebe5d8"], 300000,
        "Full-grain calf leather, rubber cupsole",
        "A low lace-up sneaker in cream calf on a quiet rubber sole."),
    ],
  ),
  look(
    { id: "burgundy-charcoal-couple", number: "22", category: "couple", name: "Wine & Slate", tone: "Burgundy", width: 588,
      mood: "Her burgundy satin blouse and charcoal skirt; his burgundy half-zip and charcoal trousers." },
    [
      piece("her-blouse", "Burgundy Satin Blouse", "shirt", ["Burgundy", "#5b1a27"], 285000,
        "Silk-blend satin",
        "A fluid satin blouse with a soft collar and long cuffed sleeves."),
      piece("her-skirt", "Charcoal Flared Midi Skirt", "skirt", ["Charcoal", "#38383b"], 274000,
        "Wool flannel, fully lined",
        "A flared midi skirt in charcoal flannel with a fitted waist."),
      BURGUNDY_PUMP("her-heels"),
      piece("his-sweater", "Burgundy Merino Half-Zip", "knit", ["Burgundy", "#5b1a27"], 253000,
        "100% extra-fine merino",
        "A fine half-zip with a ribbed stand collar and a slim body."),
      piece("his-trousers", "Charcoal Wool Trouser", "pants", ["Charcoal", "#38383b"], 253000,
        "Worsted wool, half-lined",
        "A straight trouser in charcoal wool with a pressed crease."),
      ESPRESSO_LOAFER("his-loafers"),
    ],
  ),
  look(
    { id: "black-tie-couple", number: "23", category: "couple", name: "Black Tie", tone: "Black", width: 528,
      mood: "Her bias-cut satin gown and a gold clutch; his satin-lapel dinner jacket and a white dress shirt." },
    [
      piece("her-gown", "Black Satin Slip Gown", "dress", ["Black", "#101010"], 545000,
        "Silk satin, bias cut",
        "A floor-length slip gown cut on the bias, with fine straps and a soft cowl."),
      piece("her-clutch", "Gold Metallic Clutch", "bag", ["Gold", "#c8a45e"], 250000,
        "Metallic leather, frame closure",
        "A rigid frame clutch in hammered gold leather with a clasp closure."),
      piece("his-jacket", "Satin Lapel Dinner Jacket", "jacket", ["Black", "#101010"], 419000,
        "Wool barathea, silk satin lapels",
        "A single-button dinner jacket with peak satin lapels and jetted pockets."),
      piece("his-shirt", "White Dress Shirt", "shirt", ["White", "#f8f8f6"], 78000,
        "Two-ply cotton poplin",
        "A crisp dress shirt with a spread collar and French cuffs."),
      piece("his-shoes", "Black Patent Derby", "shoes", ["Black", "#0e0e0e"], 208000,
        "Patent calf leather, leather sole",
        "A sleek evening derby in black patent calf with a plain toe."),
    ],
  ),
];

export const looks: Look[] = [...men, ...women, ...couples];

// The nude pump of look 15 also comes in burgundy, worn in look 22.
products.find((p) => p.slug === "nude-pointed-pump")!.colors.push(recolored("sage-women", "heels", "Burgundy", "#5a1a26"));

/** Catalog products for every photographed piece outside the atelier, for the seed catalog. */
export const lookProducts: SeedProduct[] = products;

/* ───────────────────────── resolving ───────────────────────── */

/**
 * Joins looks to the live catalog. A piece whose product is missing from the
 * catalog falls back to `fallback` (the seed catalog), so it stays shoppable.
 */
export function resolveLooks(products: Product[], fallback: Product[] = []): ShowroomLook[] {
  const bySlug = new Map([...fallback, ...products].map((p) => [p.slug, p]));
  return looks.map((look) => ({
    ...look,
    pieces: look.pieces.map((piece) => {
      const product = bySlug.get(piece.productSlug) ?? null;
      const color = product?.colors.find((c) => c.name === piece.colorName) ?? null;
      return {
        ...piece,
        id: `${look.id}-${piece.productSlug}`,
        name: product?.name ?? piece.name,
        priceCents: product?.priceCents ?? piece.priceCents,
        product,
        color: color ? { ...color, image: color.image ?? piece.image } : null,
      };
    }),
  }));
}

/**
 * A look's total in santim. The pieces are priced (scripts/price-looks.mts) so a
 * complete look comes to its collection's outfit price: ETB 10,000, or 15,000 for couples.
 */
export function lookTotal(look: ShowroomLook) {
  return look.pieces.reduce((n, p) => n + p.priceCents, 0);
}

/** The same total in USD cents: the sum of each piece's USD price, as the pieces show them. */
export function lookTotalUsd(look: ShowroomLook) {
  return look.pieces.reduce((n, p) => n + usdCents(p.priceCents), 0);
}

/**
 * Recoloured garments on each look's model, made by scripts/generate-colors.mts.
 * Each is a transparent layer the size of the photograph that repaints one
 * piece, so the same model can be shown wearing it in another colour.
 */
export function tintFor(lookId: string, file: string, colorName: string): string | null {
  const key = `${file}-${slugify(colorName)}`;
  return TINTS[lookId]?.includes(key) ? `/showroom/${lookId}/tint/${key}.webp` : null;
}
