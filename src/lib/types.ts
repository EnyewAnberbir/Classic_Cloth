/** A collection slug. Collections are managed in the admin dashboard, so any slug is valid. */
export type CategorySlug = string;

export type Silhouette =
  | "tee"
  | "hoodie"
  | "jacket"
  | "coat"
  | "shirt"
  | "knit"
  | "pants"
  | "dress"
  | "skirt"
  | "tie"
  | "watch"
  | "shoes"
  | "bag"
  | "jewellery";

export type Category = {
  slug: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  sort: number;
};

/** A colourway. `image` is product photography of that colourway, when there is some. */
export type ColorOption = { name: string; hex: string; image?: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  silhouette: Silhouette;
  /** Second garment for couple sets, drawn next to the first. */
  pairSilhouette: Silhouette | null;
  colors: ColorOption[];
  sizes: string[];
  tags: string[];
  materials: string;
  isFeatured: boolean;
  isNew: boolean;
  /** Optional real photography; when empty the store draws garment art. */
  images: string[];
};

export type CartLine = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  color: ColorOption;
  size: string;
  quantity: number;
  silhouette: Silhouette;
  pairSilhouette: Silhouette | null;
  /** Photo of the chosen colourway, shown in the bag instead of drawn art. */
  image?: string;
};
