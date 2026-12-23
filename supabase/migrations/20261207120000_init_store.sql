-- Ethio Classic store: catalog, profiles, carts and orders.
-- Run with `supabase db push` (or paste into the Supabase SQL editor).

create extension if not exists "pgcrypto";

-- ── Catalog ────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  tagline text not null default '',
  description text not null default '',
  accent text not null default '#ff5a1f',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  description text not null default '',
  price_cents int not null check (price_cents >= 0),
  compare_at_cents int check (compare_at_cents is null or compare_at_cents >= 0),
  silhouette text not null default 'tee',
  pair_silhouette text,
  colors jsonb not null default '[]'::jsonb,   -- [{ "name": "Ink", "hex": "#16161a" }]
  sizes text[] not null default '{}',
  tags text[] not null default '{}',
  materials text not null default '',
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create index products_featured_idx on public.products(is_featured) where is_active;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort int not null default 0
);
create index product_images_product_idx on public.product_images(product_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color text not null,
  size text not null,
  sku text unique,
  stock int not null default 0 check (stock >= 0),
  unique (product_id, color, size)
);
create index product_variants_product_idx on public.product_variants(product_id);

-- ── Customers ──────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Saved cart for signed-in shoppers (guests keep their cart in the browser).
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  color text not null,
  size text not null,
  quantity int not null default 1 check (quantity between 1 and 20),
  created_at timestamptz not null default now(),
  unique (user_id, product_id, color, size)
);

-- ── Orders ─────────────────────────────────────────────────
create type public.order_status as enum ('pending', 'paid', 'fulfilled', 'cancelled');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  status public.order_status not null default 'pending',
  subtotal_cents int not null check (subtotal_cents >= 0),
  shipping_cents int not null default 0 check (shipping_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  shipping_address jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  color text not null,
  size text not null,
  unit_price_cents int not null check (unit_price_cents >= 0),
  quantity int not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items(order_id);

-- Places an order with prices read from the catalog, never from the browser.
create or replace function public.place_order(
  p_email text,
  p_items jsonb,               -- [{ "slug": "...", "color": "...", "size": "...", "quantity": 1 }]
  p_shipping_address jsonb
) returns table (order_id uuid, order_number bigint, total_cents int)
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
  v_number bigint;
  v_subtotal int := 0;
  v_shipping int;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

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
  end loop;

  v_shipping := case when v_subtotal >= 15000 then 0 else 900 end;
  update public.orders
    set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping
    where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal + v_shipping;
end;
$$;

grant execute on function public.place_order(text, jsonb, jsonb) to anon, authenticated;

-- ── Row level security ─────────────────────────────────────
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.profiles enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Catalog is public" on public.categories for select using (true);
create policy "Active products are public" on public.products for select using (is_active);
create policy "Product images are public" on public.product_images for select using (true);
create policy "Variants are public" on public.product_variants for select using (true);

create policy "Read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Manage own cart" on public.cart_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Read own orders" on public.orders for select using (auth.uid() = user_id);
create policy "Read own order items" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
-- Orders are only written through place_order(), which runs as definer.
