import type { Category, Product } from "../lib/types";
import { lookProducts, recolored } from "./looks.ts";

/**
 * Seed catalog. Used when Supabase is not configured, and turned into
 * supabase/seed.sql by `npm run seed:sql` so the database starts with the same data.
 */
export const categories: Category[] = [
  {
    slug: "men",
    name: "Men",
    tagline: "Tailoring, softened.",
    description:
      "Cable knits, pressed wool, poplin and silk. Pieces cut to be worn together, and to be worn for years.",
    accent: "#ff5a1f",
    sort: 1,
  },
  {
    slug: "women",
    name: "Women",
    tagline: "Fluid lines, quiet strength.",
    description:
      "Bias-cut satin, sculpted rib and long, considered coats that move the way you do.",
    accent: "#c9a7ff",
    sort: 2,
  },
  {
    slug: "couple",
    name: "Couple",
    tagline: "Two wardrobes, one story.",
    description:
      "Mirrored sets designed to be worn together, or quietly borrowed for good.",
    accent: "#ff7eb6",
    sort: 3,
  },
];

const mens = ["XS", "S", "M", "L", "XL", "XXL"];

type SeedProduct = Omit<Product, "id" | "images"> & { images?: string[] };

/* ── The Atelier: photographed pieces worn in the showroom looks ── */
const img = (look: "taupe" | "navy" | "burgundy", piece: string) => `/showroom/${look}/${piece}.png`;
const waists = ["28", "30", "32", "34", "36", "38"];
const one = ["One size"];

const atelier: SeedProduct[] = [
  {
    slug: "atelier-cable-half-zip",
    name: "Cable Half-Zip Sweater",
    category: "men",
    description:
      "A dense cable knit with a ribbed stand collar and a polished metal zip, cut to sit cleanly over a shirt and tie.",
    priceCents: 136500,
    compareAtCents: null,
    silhouette: "knit",
    pairSilhouette: null,
    colors: [
      { name: "Taupe", hex: "#8f877d", image: img("taupe", "sweater") },
      { name: "Navy", hex: "#1b2238", image: img("navy", "sweater") },
      { name: "Burgundy", hex: "#4a1822", image: img("burgundy", "sweater") },
      recolored("navy", "sweater", "Forest", "#1f3d2c"),
    ],
    sizes: mens,
    tags: ["knitwear", "atelier", "cashmere blend"],
    materials: "70% merino wool, 30% cashmere, 7-gauge cable",
    isFeatured: true,
    isNew: true,
    images: [img("taupe", "sweater"), img("navy", "sweater"), img("burgundy", "sweater")],
  },
  {
    slug: "atelier-poplin-shirt",
    name: "Spread Collar Poplin Shirt",
    category: "men",
    description:
      "A crisp two-ply poplin with a softly structured spread collar and single-button barrel cuffs.",
    priceCents: 77500,
    compareAtCents: null,
    silhouette: "shirt",
    pairSilhouette: null,
    colors: [
      { name: "White", hex: "#f7f7f5", image: img("navy", "shirt") },
      recolored("navy", "shirt", "Sky", "#c9d8ea"),
      recolored("navy", "shirt", "Ecru", "#ece5d6"),
      recolored("navy", "shirt", "Black", "#151515"),
    ],
    sizes: mens,
    tags: ["shirting", "atelier"],
    materials: "100% two-ply cotton poplin, mother-of-pearl buttons",
    isFeatured: true,
    isNew: true,
    images: [img("navy", "shirt"), img("burgundy", "shirt"), img("taupe", "shirt")],
  },
  {
    slug: "atelier-pleated-trouser",
    name: "Pleated Wool Trouser",
    category: "men",
    description:
      "A single-pleat trouser in fine worsted wool, with a pressed crease and a gentle taper to the hem.",
    priceCents: 116000,
    compareAtCents: null,
    silhouette: "pants",
    pairSilhouette: null,
    colors: [
      { name: "Black", hex: "#141414", image: img("taupe", "trousers") },
      { name: "Ivory", hex: "#ece8dc", image: img("navy", "trousers") },
      { name: "Charcoal", hex: "#2e2e30", image: img("burgundy", "trousers") },
      recolored("burgundy", "trousers", "Navy", "#1b2238"),
    ],
    sizes: waists,
    tags: ["tailoring", "atelier", "wool"],
    materials: "100% worsted wool, half-lined",
    isFeatured: true,
    isNew: true,
    images: [img("taupe", "trousers"), img("navy", "trousers"), img("burgundy", "trousers")],
  },
  {
    slug: "atelier-silk-tie",
    name: "Dotted Silk Tie",
    category: "men",
    description: "A seven-fold silk tie woven with a quiet dot, finished with hand-rolled edges.",
    priceCents: 45000,
    compareAtCents: null,
    silhouette: "tie",
    pairSilhouette: null,
    colors: [
      { name: "Onyx Dot", hex: "#151515", image: img("taupe", "tie") },
      { name: "Midnight Micro-Dot", hex: "#1d2440", image: img("navy", "tie") },
      { name: "Black Pin-Dot", hex: "#0f0f0f", image: img("burgundy", "tie") },
      recolored("taupe", "tie", "Burgundy Dot", "#5a1a26"),
    ],
    sizes: one,
    tags: ["accessories", "atelier", "silk"],
    materials: "100% woven mulberry silk, 7.5 cm blade",
    isFeatured: false,
    isNew: true,
    images: [img("taupe", "tie"), img("navy", "tie"), img("burgundy", "tie")],
  },
  {
    slug: "atelier-meridian-watch",
    name: "Meridian 38 Watch",
    category: "men",
    description:
      "A slim 38 mm dress watch in gold-tone steel with a sunray dial and a sapphire crystal.",
    priceCents: 423000,
    compareAtCents: null,
    silhouette: "watch",
    pairSilhouette: null,
    colors: [
      { name: "Onyx Dial", hex: "#1a1a1a", image: img("taupe", "watch") },
      { name: "Ivory Dial", hex: "#efe6cf", image: img("navy", "watch") },
      { name: "Silver Mesh", hex: "#c9c9c6", image: img("burgundy", "watch") },
      recolored("navy", "watch", "Rose Gold", "#c98f78"),
    ],
    sizes: one,
    tags: ["accessories", "atelier", "watches"],
    materials: "Gold-tone stainless steel, sapphire crystal, Swiss quartz movement",
    isFeatured: true,
    isNew: true,
    images: [img("taupe", "watch"), img("navy", "watch"), img("burgundy", "watch")],
  },
];

// Every piece photographed in the showroom looks.
const raw: SeedProduct[] = [...atelier, ...lookProducts];

export const products: Product[] = raw.map((p, i) => ({
  ...p,
  id: `seed-${String(i + 1).padStart(3, "0")}`,
  images: p.images ?? [],
}));
