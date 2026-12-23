# Ethio Classic: animated clothing store

An original, heavily animated storefront for Ethio Classic (men, women and couple collections).

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Motion (Framer Motion) · Lenis smooth scroll · Supabase (Postgres, Auth, RLS)

## Run it

```bash
npm install
cp .env.example .env.local   # optional: leave empty for demo mode
npm run dev                  # http://localhost:3000
```

With no Supabase keys the store runs in **demo mode**: the catalog comes from `src/data/seed.ts`, the bag lives in the browser, checkout returns a `DEMO-xxxx` order number and sign-in is switched off.

## Connect Supabase

1. Create a project at supabase.com.
2. Apply the schema and seed data, either with the CLI:
   ```bash
   supabase link --project-ref <your-ref>
   supabase db push                 # runs supabase/migrations
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```
   or by pasting `supabase/migrations/*.sql` and then `supabase/seed.sql` into the SQL editor.
3. Put the project URL and the **publishable** key (`sb_publishable_…`) in `.env` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The secret key (`sb_secret_…`) goes in `SUPABASE_SECRET_KEY` only, never in a `NEXT_PUBLIC_` variable: the browser would receive it and Supabase rejects it there ("Forbidden use of secret API key in browser").
4. In Supabase → Authentication → URL configuration, add `http://localhost:3000/auth/callback` (and your production URL) as redirect URLs.

After editing `src/data/seed.ts`, regenerate the SQL with `npm run seed:sql`.

## What's in the database

| Table | Purpose |
| --- | --- |
| `categories` | men, women, couple |
| `products` | name, price, colours, sizes, silhouette, flags (featured/new/active) |
| `product_images` | real photography (when present it replaces the drawn garment art) |
| `product_variants` | stock per colour and size |
| `profiles` | created automatically for each new auth user |
| `cart_items` | saved bag for signed-in shoppers (schema ready, sync not wired yet) |
| `orders`, `order_items` | written only through `place_order()`, which reprices every line from the catalog |

| `looks`, `look_pieces` | the showroom: each look's photograph and the products worn in it |
| `site_settings` | page copy and shipping rates, one JSON value per key |
| `admin_emails` | emails that are admins as soon as they sign up |

Row level security is on for every table: the catalog is public, and people can only read their own profile, bag and orders. Admins (`profiles.role = 'admin'`, checked by `public.is_admin()`) can read and write everything through the same policies.

## Admin dashboard (CMS)

`/admin` manages orders, products (colours, photographs, stock), collections, showroom looks, customers and roles, page copy, shipping rates and uploaded media. Saving refreshes the store at once (`updateTag`).

1. Run `supabase/migrations/20261209120000_admin_cms.sql`, then `20261209120100_showroom_looks.sql`, in the SQL editor.
2. Create an admin: `npm run admin:create -- <email> <password> "Full name"` (uses `SUPABASE_SECRET_KEY`).
3. Sign in at `/account/login`: admins are taken straight to `/admin`.

After editing `src/data/looks.ts`, regenerate the looks SQL with `npm run looks:sql`.

## Pricing (ETB, with USD)

Prices are set in Ethiopian birr and stored in santim (ETB × 100) in every `*_cents` column. USD is shown beside them at a fixed rate of **1 USD = 190 ETB** (`src/lib/pricing.ts`, no live rates). Each USD unit price is rounded to the cent, and totals add up the lines as shown.

A complete look costs **ETB 10,000 ($52.63)** for men and women, and **ETB 15,000 ($78.95)** for couples. Each piece's share follows its relative value.

- `npm run prices` prints every look's pieces and checks that each look adds up exactly, in ETB and in USD.
- `npm run prices -- --write` writes the prices into `src/data/looks.ts` and `src/data/seed.ts`, and regenerates `supabase/migrations/20261210120000_etb_pricing.sql`. Then run `npm run seed:sql`.
- Apply `20261210120000_etb_pricing.sql` in the SQL editor to switch a live database over. It sets the prices and converts the remaining USD amounts (shipping rates, other products, existing orders) once. Cards are charged in USD, while Telebirr and CBE are charged in ETB. Each order records the amount due in both currencies.

## Animation inventory

Preloader counter and curtain · page-transition colour wipe · Lenis smooth scroll · scroll progress bar · custom blend-mode cursor with labels · kinetic split-letter headings · mouse-parallax floating garments · rotating text badge · velocity-reactive marquee · pinned horizontal collections scroller · 3D tilt cards with glare · colour-swap and quick-add on cards · filter grid with layout animations · word-by-word scroll-lit manifesto · couple garments that merge on scroll · counting stats · drag-to-spin product view · shared-layout size and colour pickers · morphing add-to-bag button · spring cart drawer with free-shipping meter · multi-step animated checkout · confetti order confirmation · hide-on-scroll header and circular-reveal mobile menu.

Everything respects `prefers-reduced-motion`.

## Project layout

```
src/app/              routes: home, collections, products, cart, checkout, account, auth
src/components/motion reusable animation primitives
src/components/home   home page sections
src/components/product garment art, product card, filterable grid
src/components/cart   bag store (localStorage) and drawer
src/lib/catalog.ts    data access (Supabase or seed fallback, cached with "use cache")
src/lib/supabase/     browser, server and public clients
src/proxy.ts          refreshes the Supabase session on account/checkout routes
supabase/             migrations and seed.sql
```

## Next steps

- Payments: plug Stripe Checkout into `src/app/checkout/actions.ts` and mark orders `paid` from a webhook.
- Real photography: upload to Supabase Storage and add rows to `product_images`.
- Sync the bag to `cart_items` when a shopper signs in.
- Admin: a small dashboard for products, stock and orders.
