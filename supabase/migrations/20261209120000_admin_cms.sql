-- Ethio Classic admin dashboard and CMS.
--   · roles on profiles, with an allow-list of admin emails (enyew@admin.com)
--   · admin write access to the whole catalog, orders and customers, through RLS
--   · CMS tables: looks (the showroom), look_pieces and site_settings (page copy)
--   · a public "media" storage bucket that only admins can write to
--   · place_order() reads its shipping rates from site_settings
--
-- Paste the whole file into the Supabase SQL editor and run it, then run
-- 20261209120100_showroom_looks.sql. Both are safe to run more than once.

-- ── Roles ──────────────────────────────────────────────────
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('customer', 'admin'));

-- Whoever signs up (or is created) with one of these emails becomes an admin.
create table if not exists public.admin_emails (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
insert into public.admin_emails (email) values ('enyew@admin.com') on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.email,
    case when exists (select 1 from public.admin_emails a where a.email = lower(new.email))
      then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Every existing account gets a profile with its email; listed emails become admins.
insert into public.profiles (id, full_name, email)
select u.id, u.raw_user_meta_data ->> 'full_name', u.email from auth.users u
on conflict (id) do update set email = excluded.email;

update public.profiles p set role = 'admin'
from auth.users u
where u.id = p.id and lower(u.email) in (select email from public.admin_emails);

-- Shoppers may change their own name, never their role.
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Admins change roles through this function only. An admin cannot demote themself.
create or replace function public.admin_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  if p_role not in ('customer', 'admin') then
    raise exception 'Unknown role %', p_role;
  end if;
  if p_user = auth.uid() and p_role <> 'admin' then
    raise exception 'You cannot remove your own admin access';
  end if;
  update public.profiles set role = p_role where id = p_user;
end;
$$;
revoke execute on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- ── Orders: one more status, notes and a change time ───────
alter type public.order_status add value if not exists 'shipped' after 'paid';
alter table public.orders add column if not exists notes text not null default '';
alter table public.orders add column if not exists updated_at timestamptz not null default now();

-- ── CMS: the showroom ──────────────────────────────────────
create table if not exists public.looks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  number text not null default '',
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  tone text not null default '',
  mood text not null default '',
  model_image text not null default '',
  width int not null default 520 check (width > 0),
  height int not null default 1024 check (height > 0),
  sort int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists looks_category_idx on public.looks(category_id);

create table if not exists public.look_pieces (
  id uuid primary key default gen_random_uuid(),
  look_id uuid not null references public.looks(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null default '',
  image text not null default '',
  kind text not null default '',
  file text not null default '',
  anchor_x real not null default 0.5 check (anchor_x between 0 and 1),
  anchor_y real not null default 0.5 check (anchor_y between 0 and 1),
  sort int not null default 0
);
create index if not exists look_pieces_look_idx on public.look_pieces(look_id);

-- ── CMS: page copy and store settings ──────────────────────
create table if not exists public.site_settings (
  key text primary key check (key ~ '^[a-z0-9_]+$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Defaults: the copy the store shipped with. Existing values are kept on a re-run.
insert into public.site_settings (key, value) values
  ('brand', jsonb_build_object('name', 'Ethio Classic', 'house', 'Maison Ethio Classic', 'season', 'Autumn · Winter 2026')),
  ('shipping', jsonb_build_object(
    'free_over_cents', 15000,
    'flat_cents', 900,
    'note', 'Complimentary shipping over $150 · 30-day returns',
    'returns_text', 'Dispatched within 1 to 3 business days. Complimentary returns within 30 days, unworn with tags.')),
  ('home', jsonb_build_object(
    'eyebrow', 'Ethio Classic — Autumn · Winter MMXXVI',
    'title', 'The Approach',
    'chapter1_eyebrow', 'Look 01 · Stone Quiet',
    'chapter1_text', 'Taupe cable half-zip, poplin, black pleated wool, an onyx dial.',
    'chapter2_eyebrow', 'II',
    'chapter2_text', 'Every line, considered.',
    'chapter3_eyebrow', 'III',
    'chapter3_text', 'The house at the end of the path.',
    'door_eyebrow', 'The showroom is open',
    'door_title', 'Twenty-three looks, three rooms.',
    'door_cta', 'Enter the showroom',
    'poster_image', '/showroom/taupe/full-outfit.png')),
  ('collections_page', jsonb_build_object(
    'eyebrow', 'Autumn · Winter 2026',
    'title', 'Collection',
    'tagline', 'Everything, considered.',
    'description', 'Tailoring, knitwear and accessories for men, women and the two of you. Made in small runs, built to last.')),
  ('showroom_page', jsonb_build_object(
    'title', 'The showroom',
    'description', 'Twenty-three looks in three rooms: men, women and couples. Turn the ring, open a look, and shop it piece by piece.')),
  ('login_page', jsonb_build_object(
    'eyebrow', 'Client account',
    'title', 'Welcome to the',
    'title_emphasis', 'maison.',
    'intro', 'Follow your orders, keep your bag across devices and receive private previews of new collections.',
    'image', '/showroom/navy/full-outfit.png')),
  ('footer', jsonb_build_object('copyright', '© 2026 Ethio Classic')),
  ('seo', jsonb_build_object(
    'title', 'Ethio Classic · Maison of the considered wardrobe',
    'description', 'Ethio Classic tailoring, knitwear and accessories for men, women and couples. Explore the showroom and shop each look piece by piece.'))
on conflict (key) do nothing;

-- ── Row level security ─────────────────────────────────────
alter table public.admin_emails enable row level security;
alter table public.looks enable row level security;
alter table public.look_pieces enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Active looks are public" on public.looks;
create policy "Active looks are public" on public.looks for select using (is_active);
drop policy if exists "Look pieces are public" on public.look_pieces;
create policy "Look pieces are public" on public.look_pieces for select using (true);
drop policy if exists "Settings are public" on public.site_settings;
create policy "Settings are public" on public.site_settings for select using (true);

-- Admins: full access to the catalog and the CMS.
do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'product_images', 'product_variants',
                           'looks', 'look_pieces', 'site_settings', 'admin_emails']
  loop
    execute format('drop policy if exists "Admins manage %1$s" on public.%1$I', t);
    execute format(
      'create policy "Admins manage %1$s" on public.%1$I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Admins: read and update every order, read every customer.
drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders" on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items" on public.order_items for select to authenticated using (public.is_admin());
drop policy if exists "Admins read profiles" on public.profiles;
create policy "Admins read profiles" on public.profiles for select to authenticated using (public.is_admin());

-- ── Media storage ──────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "Media is public" on storage.objects;
create policy "Media is public" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "Admins upload media" on storage.objects;
create policy "Admins upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "Admins update media" on storage.objects;
create policy "Admins update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin());
drop policy if exists "Admins delete media" on storage.objects;
create policy "Admins delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- ── Checkout reads its shipping rates from the CMS ─────────
create or replace function public.place_order(
  p_email text,
  p_items jsonb,
  p_shipping_address jsonb
) returns table (order_id uuid, order_number bigint, total_cents int)
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
  v_number bigint;
  v_subtotal int := 0;
  v_shipping int;
  v_free int;
  v_flat int;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  select (s.value ->> 'free_over_cents')::int, (s.value ->> 'flat_cents')::int
    into v_free, v_flat
    from public.site_settings s where s.key = 'shipping';
  v_free := coalesce(v_free, 15000);
  v_flat := coalesce(v_flat, 900);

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

  v_shipping := case when v_subtotal >= v_free then 0 else v_flat end;
  update public.orders
    set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping
    where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal + v_shipping;
end;
$$;

grant execute on function public.place_order(text, jsonb, jsonb) to anon, authenticated;
