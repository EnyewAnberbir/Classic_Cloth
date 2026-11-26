// Prices every showroom piece in ETB so each complete look costs exactly its
// collection's outfit price, in ETB and in USD at the fixed rate.
//
//   npm run prices            print the price table and check every look
//   npm run prices -- --write also write the prices into src/data/looks.ts and seed.ts,
//                             and the migration that sets them in the database
//
// After --write, run `npm run seed:sql` so supabase/seed.sql has the same prices.
//
// How it works: looks are priced in order. A piece already priced by an earlier
// look (the atelier pieces, and shoes shared between looks) keeps its price; the
// rest of the outfit price is shared among the look's other pieces in proportion
// to their relative value (WEIGHTS below, from the previous catalog), in
// whole tens of birr. Then a few birr move between two of those pieces, if
// needed, so that the pieces' USD prices (each rounded to the cent) also add up
// to the outfit's exact USD total.
import { readFileSync, writeFileSync } from "node:fs";
import { looks, slugify } from "../src/data/looks.ts";
import { OUTFIT_PRICE_ETB, USD_RATE, usdCents } from "../src/lib/pricing.ts";

const MIGRATION = "supabase/migrations/20261210120000_etb_pricing.sql";

/**
 * Relative value of each piece (its price in the previous catalog, in dollars).
 * Only the ratios within a look matter. Kept here so the prices are reproducible.
 */
const WEIGHTS: Record<string, number> = {
  "atelier-cable-half-zip": 285,
  "atelier-poplin-shirt": 165,
  "atelier-pleated-trouser": 245,
  "atelier-silk-tie": 95,
  "atelier-meridian-watch": 890,
  "espresso-penny-loafer": 425,
  "olive-nylon-bomber": 495,
  "stone-cotton-chino": 195,
  "court-leather-sneaker": 295,
  "meridian-40-steel-watch": 790,
  "charcoal-wool-overcoat": 1120,
  "merino-roll-neck": 225,
  "slim-black-wool-trouser": 235,
  "black-leather-chelsea-boot": 495,
  "washed-linen-shirt": 175,
  "pleated-sand-trouser": 245,
  "tan-penny-loafer": 425,
  "riviera-leather-watch": 645,
  "forest-merino-quarter-zip": 265,
  "oxford-button-down-shirt": 155,
  "navy-flannel-trouser": 245,
  "navy-wool-suit-jacket": 795,
  "navy-wool-suit-trouser": 325,
  "fine-twill-dress-shirt": 165,
  "black-oxford-shoe": 525,
  "tan-suede-zip-jacket": 895,
  "black-merino-crewneck": 195,
  "black-slim-jean": 195,
  "polished-chelsea-boot": 495,
  "ivory-cable-crewneck": 295,
  "black-straight-trouser": 225,
  "horsebit-leather-loafer": 495,
  "tan-top-handle-bag": 895,
  "black-silk-satin-blouse": 295,
  "ivory-wide-leg-trouser": 265,
  "black-pointed-pump": 455,
  "black-structured-top-handle-bag": 1120,
  "oversized-charcoal-blazer": 595,
  "grey-pleated-wide-trouser": 255,
  "white-leather-sneaker": 275,
  "grey-leather-hobo-bag": 795,
  "camel-belted-trench": 985,
  "indigo-straight-jean": 195,
  "brown-leather-ankle-boot": 525,
  "brown-domed-bag": 895,
  "burgundy-rib-roll-neck": 245,
  "black-wool-midi-skirt": 295,
  "black-knee-high-boot": 695,
  "black-envelope-clutch": 495,
  "sage-silk-blouse": 295,
  "ivory-pleated-midi-skirt": 275,
  "nude-pointed-pump": 455,
  "cream-top-handle-bag": 925,
  "navy-double-breasted-blazer": 645,
  "ivory-tailored-trouser": 245,
  "brown-leather-ballet-flat": 345,
  "cognac-leather-tote": 845,
  "black-draped-midi-dress": 695,
  "black-leather-clutch": 455,
  "gold-dome-hoop-earrings": 245,
  "black-strappy-sandal": 425,
  "ivory-tailored-blazer": 595,
  "black-wide-trouser": 245,
  "black-cashmere-roll-neck": 345,
  "ivory-wool-trouser": 245,
  "black-penny-loafer": 425,
  "camel-belted-wrap-coat": 1095,
  "cream-a-line-midi-skirt": 265,
  "ivory-heeled-boot": 595,
  "camel-wool-overcoat": 1150,
  "cream-crewneck-sweater": 245,
  "espresso-leather-derby": 445,
  "navy-sleeveless-midi-dress": 495,
  "white-leather-ballet-flat": 325,
  "white-linen-shirt": 165,
  "navy-cotton-trouser": 195,
  "white-leather-slip-on": 295,
  "olive-v-neck-cardigan": 245,
  "sand-pleated-trouser": 235,
  "olive-wool-overshirt": 295,
  "sand-cotton-chino": 195,
  "cream-leather-sneaker": 275,
  "burgundy-satin-blouse": 275,
  "charcoal-flared-midi-skirt": 265,
  "burgundy-merino-half-zip": 245,
  "charcoal-wool-trouser": 245,
  "black-satin-slip-gown": 1295,
  "gold-metallic-clutch": 595,
  "satin-lapel-dinner-jacket": 995,
  "white-dress-shirt": 185,
  "black-patent-derby": 495,
};
const weight = new Map(Object.entries(WEIGHTS));
for (const look of looks) for (const p of look.pieces) {
  if (!weight.has(p.productSlug)) throw new Error(`Add a weight for ${p.productSlug} to WEIGHTS`);
}

const price = new Map<string, number>(); // slug → whole birr
const usd = (birr: number) => usdCents(birr * 100);

for (const look of looks) {
  const target = OUTFIT_PRICE_ETB[look.category];
  if (!target) throw new Error(`No outfit price for collection "${look.category}"`);
  const slugs = look.pieces.map((p) => p.productSlug);
  const fixed = slugs.filter((s) => price.has(s));
  const free = slugs.filter((s) => !price.has(s));
  const left = target - fixed.reduce((n, s) => n + price.get(s)!, 0);
  // Every piece already priced (looks 02 and 03 wear look 01's pieces): checked below.
  if (!free.length && left === 0) continue;
  if (!free.length || left <= 0) throw new Error(`Look ${look.id} cannot reach ${target} ETB`);

  // Share `left` in tens of birr by largest remainder, so the shares sum exactly.
  const w = free.map((s) => weight.get(s)!);
  const sum = w.reduce((a, b) => a + b, 0);
  const raw = w.map((x) => (x / sum) * (left / 10));
  const share = raw.map(Math.floor);
  let rest = left / 10 - share.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => {
    if (rest-- > 0) share[i]++;
  });
  const birr = share.map((x) => x * 10);

  // Line up the USD total: move d birr from one free piece to another, smallest d first.
  const usdTarget = usdCents(target * 100);
  const usdOf = () => [...fixed.map((s) => price.get(s)!), ...birr].reduce((n, b) => n + usd(b), 0);
  search: for (const d of [0, 5, 10, 1, 2, 3, 4, 6, 7, 8, 9, 15, 20, 11, 12, 13, 14, 16, 17, 18, 19]) {
    if (d === 0) {
      if (usdOf() === usdTarget) break;
      continue;
    }
    for (let a = 0; a < birr.length; a++) {
      for (let b = 0; b < birr.length; b++) {
        if (a === b) continue;
        birr[a] += d; birr[b] -= d;
        if (usdOf() === usdTarget) break search;
        birr[a] -= d; birr[b] += d;
      }
    }
  }
  if (usdOf() !== usdTarget) throw new Error(`Look ${look.id}: could not match ${usdTarget} USD cents`);
  free.forEach((s, i) => price.set(s, birr[i]));
}

/* ── Report and check ── */
const fmt = (n: number) => n.toLocaleString("en-US");
const $ = (c: number) => `$${(c / 100).toFixed(2)}`;
let ok = true;
for (const look of looks) {
  const target = OUTFIT_PRICE_ETB[look.category];
  const etb = look.pieces.reduce((n, p) => n + price.get(p.productSlug)!, 0);
  const cents = look.pieces.reduce((n, p) => n + usd(price.get(p.productSlug)!), 0);
  const good = etb === target && cents === usdCents(target * 100);
  ok &&= good;
  console.log(`\nLook ${look.number} ${look.name} (${look.category}) — ETB ${fmt(etb)} · ${$(cents)} ${good ? "✓" : "✗"}`);
  for (const p of look.pieces) {
    const b = price.get(p.productSlug)!;
    console.log(`  ${p.kind.padEnd(26)} ${p.name.padEnd(34)} ETB ${fmt(b).padStart(6)}  ${$(usd(b)).padStart(7)}`);
  }
}
console.log(`\n1 USD = ${USD_RATE} ETB · ${price.size} products · ${ok ? "all looks match" : "MISMATCH"}`);
if (!ok) process.exit(1);

/* ── Write into the sources (prices are stored in santim: birr × 100) ── */
if (process.argv.includes("--write")) {
  const cents = (slug: string) => {
    const b = price.get(slug);
    if (b == null) throw new Error(`No price for ${slug}`);
    return String(b * 100);
  };

  let looksSrc = readFileSync("src/data/looks.ts", "utf8");
  // piece("file", "Name", "silhouette", ["Colour", "#hex"], PRICE,
  looksSrc = looksSrc.replace(/(piece\("[^"]+", "([^"]+)", "[^"]+", \[[^\]]+\], )\d+/g, (_, head, name) => head + cents(slugify(name)));
  // { file: "…", slug: "…", …, price: PRICE, … }  (the atelier pieces)
  looksSrc = looksSrc.replace(/(slug: "([^"]+)",[^\n]*?price: )\d+/g, (_, head, slug) => head + cents(slug));
  // wear("slug", "Name", "Colour", PRICE, …)  (shoes shared between looks; may span lines)
  looksSrc = looksSrc.replace(/(wear\(\s*"([^"]+)", "[^"]+", "[^"]+", )\d+/g, (_, head, slug) => head + cents(slug));
  writeFileSync("src/data/looks.ts", looksSrc);

  let seedSrc = readFileSync("src/data/seed.ts", "utf8");
  // slug: "…", … priceCents: PRICE  (the atelier products)
  seedSrc = seedSrc.replace(/(slug: "(atelier-[^"]+)",[\s\S]*?priceCents: )\d+/g, (_, head, slug) => head + cents(slug));
  writeFileSync("src/data/seed.ts", seedSrc);

  const values = [...price].map(([slug, b]) => `  ('${slug}', ${b * 100})`).join(",\n");
  writeFileSync(MIGRATION, migrationSql(values));
  console.log(`Wrote prices into src/data/looks.ts, src/data/seed.ts and ${MIGRATION}`);
}

/* ── The migration that brings a live database over to ETB ── */
function migrationSql(values: string) {
  return `-- ETB pricing. Generated by scripts/price-looks.mts (npm run prices -- --write).
--
-- Prices are now set in Ethiopian birr and stored in santim (ETB × 100) in every
-- *_cents column. USD is derived at a fixed rate of 1 USD = ${USD_RATE} ETB.
-- Each complete look costs ${OUTFIT_PRICE_ETB.men.toLocaleString("en-US")} ETB (men, women) or ${OUTFIT_PRICE_ETB.couple.toLocaleString("en-US")} ETB (couples).
--
--   1. Sets the price of every showroom piece.
--   2. Once only (marked by the 'currency' row in site_settings): converts what was
--      still in US cents to santim at the fixed rate: other products, the shipping
--      rates, and existing orders.
--   3. place_order() also records what the payment is due in: ETB, and USD for cards.
--
-- Safe to run more than once.

-- ── 1. Showroom prices ─────────────────────────────────────
update public.products p
   set price_cents = v.price, compare_at_cents = null, updated_at = now()
  from (values
${values}
  ) as v(slug, price)
 where p.slug = v.slug;

-- ── 2. One-time conversion of USD amounts ──────────────────
do $$
begin
  if exists (select 1 from public.site_settings where key = 'currency') then
    return;
  end if;

  -- Products outside the showroom (retired, or added in the dashboard).
  update public.products
     set price_cents = price_cents * ${USD_RATE},
         compare_at_cents = compare_at_cents * ${USD_RATE}
   where slug not in (select v.slug from (values
${values}
   ) as v(slug, price));

  update public.order_items set unit_price_cents = unit_price_cents * ${USD_RATE};
  update public.orders
     set subtotal_cents = subtotal_cents * ${USD_RATE},
         shipping_cents = shipping_cents * ${USD_RATE},
         total_cents = total_cents * ${USD_RATE};

  update public.site_settings
     set value = value
       || jsonb_build_object(
            'free_over_cents', coalesce((value ->> 'free_over_cents')::int, 15000) * ${USD_RATE},
            'flat_cents', coalesce((value ->> 'flat_cents')::int, 900) * ${USD_RATE})
       || case when value ->> 'note' = 'Complimentary shipping over $150 · 30-day returns'
               then jsonb_build_object('note', 'Complimentary shipping over ETB 28,500 · 30-day returns')
               else '{}'::jsonb end,
         updated_at = now()
   where key = 'shipping';

  insert into public.site_settings (key, value)
  values ('currency', jsonb_build_object('code', 'ETB', 'usd_rate', ${USD_RATE}));
end;
$$;

-- ── 3. Orders record the amount due, in ETB and USD ────────
create or replace function public.place_order(
  p_email text,
  p_items jsonb,
  p_shipping_address jsonb
) returns table (order_id uuid, order_number bigint, total_cents int)
language plpgsql security definer set search_path = '' as $fn$
declare
  v_order_id uuid;
  v_number bigint;
  v_subtotal int := 0;
  v_subtotal_usd int := 0;
  v_shipping int;
  v_free int;
  v_flat int;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
  v_total_usd int;
  v_address jsonb := p_shipping_address;
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  select (s.value ->> 'free_over_cents')::int, (s.value ->> 'flat_cents')::int
    into v_free, v_flat
    from public.site_settings s where s.key = 'shipping';
  v_free := coalesce(v_free, ${15000 * USD_RATE});
  v_flat := coalesce(v_flat, ${900 * USD_RATE});

  insert into public.orders (user_id, email, subtotal_cents, total_cents, shipping_address)
  values (auth.uid(), p_email, 0, 0, p_shipping_address)
  returning id, number into v_order_id, v_number;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product from public.products
      where slug = v_item ->> 'slug' and is_active;
    if not found then
      raise exception 'Unknown product %', v_item ->> 'slug';
    end if;
    v_qty := least(greatest((v_item ->> 'quantity')::int, 1), 20);
    insert into public.order_items (order_id, product_id, name, color, size, unit_price_cents, quantity)
    values (v_order_id, v_product.id, v_product.name, v_item ->> 'color', v_item ->> 'size',
            v_product.price_cents, v_qty);
    v_subtotal := v_subtotal + v_product.price_cents * v_qty;
    -- USD as the store shows it: each unit price converted to the cent, times the quantity.
    v_subtotal_usd := v_subtotal_usd + round(v_product.price_cents / ${USD_RATE}.0)::int * v_qty;
  end loop;

  v_shipping := case when v_subtotal >= v_free then 0 else v_flat end;
  v_total_usd := v_subtotal_usd + round(v_shipping / ${USD_RATE}.0)::int;

  if jsonb_typeof(v_address -> 'payment') = 'object' then
    v_address := jsonb_set(v_address, '{payment}', (v_address -> 'payment') || jsonb_build_object(
      'currency', case when v_address -> 'payment' ->> 'method' = 'card' then 'USD' else 'ETB' end,
      'amount_etb_cents', v_subtotal + v_shipping,
      'amount_usd_cents', v_total_usd,
      'usd_rate', ${USD_RATE}));
  end if;

  update public.orders
    set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping,
        shipping_address = v_address
    where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal + v_shipping;
end;
$fn$;

grant execute on function public.place_order(text, jsonb, jsonb) to anon, authenticated;
`;
}
