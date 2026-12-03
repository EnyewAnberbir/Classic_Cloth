-- Checkout: home delivery or pickup in store.
--
-- The checkout records shipping_address.delivery = 'delivery' | 'pickup', plus the
-- customer's phone and, for deliveries, the map location (lat, lng). Pickup orders
-- are collected at the store, so they carry no shipping charge.
--
-- Same function as in 20261210120000_etb_pricing.sql, with the pickup rule added.
-- Run that migration first. Safe to run more than once.

-- ── Orders record the amount due, in ETB and USD; pickup ships free ──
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
  v_free := coalesce(v_free, 2850000);
  v_flat := coalesce(v_flat, 171000);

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
    v_subtotal_usd := v_subtotal_usd + round(v_product.price_cents / 190.0)::int * v_qty;
  end loop;

  -- Collected in store: nothing to ship.
  v_shipping := case
    when p_shipping_address ->> 'delivery' = 'pickup' then 0
    when v_subtotal >= v_free then 0
    else v_flat
  end;
  v_total_usd := v_subtotal_usd + round(v_shipping / 190.0)::int;

  if jsonb_typeof(v_address -> 'payment') = 'object' then
    v_address := jsonb_set(v_address, '{payment}', (v_address -> 'payment') || jsonb_build_object(
      'currency', case when v_address -> 'payment' ->> 'method' = 'card' then 'USD' else 'ETB' end,
      'amount_etb_cents', v_subtotal + v_shipping,
      'amount_usd_cents', v_total_usd,
      'usd_rate', 190));
  end if;

  update public.orders
    set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping,
        shipping_address = v_address
    where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal + v_shipping;
end;
$fn$;

grant execute on function public.place_order(text, jsonb, jsonb) to anon, authenticated;
