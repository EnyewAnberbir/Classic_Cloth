/**
 * Store copy and settings that are edited in the admin dashboard (Content).
 * Stored in public.site_settings as one JSON value per key. The defaults here are
 * used for any field the database does not have yet, and in demo mode.
 */
export const DEFAULT_SETTINGS = {
  brand: {
    name: "Ethio Classic",
    house: "Maison Ethio Classic",
    season: "Autumn · Winter 2026",
  },
  shipping: {
    // In santim (ETB × 100): ETB 28,500 and ETB 1,710, the previous $150 and $9 at 1 USD = 190 ETB.
    free_over_cents: 2_850_000,
    flat_cents: 171_000,
    note: "Complimentary shipping over ETB 28,500 · 30-day returns",
    returns_text: "Dispatched within 1 to 3 business days. Complimentary returns within 30 days, unworn with tags.",
  },
  store: {
    support_phone: "0909090909",
    support_hours: "Every day, 8:00 to 20:00",
    pickup_name: "Ethio Classic atelier",
    pickup_address: "Bole Road, Addis Ababa",
    pickup_hours: "Monday to Saturday, 9:00 to 19:00",
    pickup_note: "Ready for collection within 24 hours. Bring the order number and an ID.",
  },
  payments: {
    cbe_account_name: "Ethio Classic",
    cbe_account_number: "1000 0000 0000",
  },
  home: {
    eyebrow: "Ethio Classic — Autumn · Winter MMXXVI",
    title: "The Approach",
    chapter1_eyebrow: "Look 01 · Stone Quiet",
    chapter1_text: "Taupe cable half-zip, poplin, black pleated wool, an onyx dial.",
    chapter2_eyebrow: "II",
    chapter2_text: "Every line, considered.",
    chapter3_eyebrow: "III",
    chapter3_text: "The house at the end of the path.",
    door_eyebrow: "The showroom is open",
    door_title: "Twenty-three looks, three rooms.",
    door_cta: "Enter the showroom",
    poster_image: "/showroom/taupe/full-outfit.png",
  },
  collections_page: {
    eyebrow: "Autumn · Winter 2026",
    title: "Collection",
    tagline: "Everything, considered.",
    description:
      "Tailoring, knitwear and accessories for men, women and the two of you. Made in small runs, built to last.",
  },
  showroom_page: {
    title: "The showroom",
    description:
      "Twenty-three looks in three rooms: men, women and couples. Turn the ring, open a look, and shop it piece by piece.",
  },
  login_page: {
    eyebrow: "Client account",
    title: "Welcome to the",
    title_emphasis: "maison.",
    intro: "Follow your orders, keep your bag across devices and receive private previews of new collections.",
    image: "/showroom/navy/full-outfit.png",
  },
  footer: {
    copyright: "© 2026 Ethio Classic",
  },
  seo: {
    title: "Ethio Classic · Maison of the considered wardrobe",
    description:
      "Ethio Classic tailoring, knitwear and accessories for men, women and couples. Explore the showroom and shop each look piece by piece.",
  },
};

export type SiteSettings = typeof DEFAULT_SETTINGS;
export type SettingsKey = keyof SiteSettings;

/** Fills every missing field from the defaults, and keeps only known keys of the right type. */
export function mergeSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, Record<string, unknown>>;
  for (const { key, value } of rows) {
    const base = out[key];
    if (!base || !value || typeof value !== "object") continue;
    for (const [field, v] of Object.entries(value as Record<string, unknown>)) {
      if (field in base && typeof v === typeof base[field]) base[field] = v;
    }
  }
  return out as SiteSettings;
}

/** How each settings group is edited in the dashboard. */
export const SETTINGS_FORM: {
  key: SettingsKey;
  title: string;
  help: string;
  fields: { name: string; label: string; type?: "text" | "textarea" | "money" | "image" }[];
}[] = [
  {
    key: "brand",
    title: "Brand",
    help: "The store name: the wordmark in the header and dashboard, page titles, the intro screen and the sign-in page.",
    fields: [
      { name: "name", label: "Store name (wordmark)" },
      { name: "house", label: "House name (intro screen)" },
      { name: "season", label: "Season line (intro screen)" },
    ],
  },
  {
    key: "shipping",
    title: "Shipping and returns",
    help: "Used by the bag, checkout and the order total the database calculates.",
    fields: [
      { name: "free_over_cents", label: "Free shipping from (ETB)", type: "money" },
      { name: "flat_cents", label: "Flat shipping rate (ETB)", type: "money" },
      { name: "note", label: "Shipping note (bag, product page, menu)" },
      { name: "returns_text", label: "Shipping and returns text (product page)", type: "textarea" },
    ],
  },
  {
    key: "store",
    title: "Store and support",
    help: "The support line shown at checkout, and the store where customers pick up in person.",
    fields: [
      { name: "support_phone", label: "Support phone number" },
      { name: "support_hours", label: "Support hours" },
      { name: "pickup_name", label: "Pickup store name" },
      { name: "pickup_address", label: "Pickup store address" },
      { name: "pickup_hours", label: "Pickup opening hours" },
      { name: "pickup_note", label: "Pickup note", type: "textarea" },
    ],
  },
  {
    key: "payments",
    title: "Payments",
    help: "Shown at checkout to customers who pay by CBE bank transfer.",
    fields: [
      { name: "cbe_account_name", label: "CBE account name" },
      { name: "cbe_account_number", label: "CBE account number" },
    ],
  },
  {
    key: "home",
    title: "Home page film",
    help: "The titles laid over the film on the home page.",
    fields: [
      { name: "eyebrow", label: "Opening eyebrow" },
      { name: "title", label: "Opening title" },
      { name: "chapter1_eyebrow", label: "Chapter 1 eyebrow" },
      { name: "chapter1_text", label: "Chapter 1 text", type: "textarea" },
      { name: "chapter2_eyebrow", label: "Chapter 2 eyebrow" },
      { name: "chapter2_text", label: "Chapter 2 text", type: "textarea" },
      { name: "chapter3_eyebrow", label: "Chapter 3 eyebrow" },
      { name: "chapter3_text", label: "Chapter 3 text", type: "textarea" },
      { name: "door_eyebrow", label: "Showroom door eyebrow" },
      { name: "door_title", label: "Showroom door title" },
      { name: "door_cta", label: "Showroom door button" },
      { name: "poster_image", label: "Poster image (shown without WebGL)", type: "image" },
    ],
  },
  {
    key: "collections_page",
    title: "Collection page",
    help: "The header of /collections, the page with every product.",
    fields: [
      { name: "eyebrow", label: "Eyebrow" },
      { name: "title", label: "Title" },
      { name: "tagline", label: "Tagline" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  {
    key: "showroom_page",
    title: "Showroom page",
    help: "The page title and search description of /showroom.",
    fields: [
      { name: "title", label: "Page title" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  {
    key: "login_page",
    title: "Sign-in page",
    help: "The client account sign-in and sign-up page.",
    fields: [
      { name: "eyebrow", label: "Eyebrow" },
      { name: "title", label: "Title" },
      { name: "title_emphasis", label: "Title, in italics" },
      { name: "intro", label: "Introduction", type: "textarea" },
      { name: "image", label: "Image", type: "image" },
    ],
  },
  {
    key: "seo",
    title: "Search and sharing",
    help: "The default page title and description search engines show.",
    fields: [
      { name: "title", label: "Default title" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
];
