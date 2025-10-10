-- Stock every colour and size of the catalog with 25 units. Variants that already
-- exist keep their stock; those of retired colours stay, for the orders that name them.
insert into public.product_variants (product_id, color, size, sku, stock)
select p.id, c ->> 'name', s, upper(p.slug || '-' || (c ->> 'name') || '-' || replace(s, ' ', '')), 25
from public.products p
cross join lateral jsonb_array_elements(p.colors) c
cross join lateral unnest(p.sizes) s
where p.is_active
on conflict do nothing;

-- What the catalog holds now.
select
  (select count(*) from public.categories) as collections,
  (select count(*) from public.products where is_active) as active_products,
  (select count(*) from public.product_images) as photographs,
  (select count(*) from public.product_variants) as variants;
