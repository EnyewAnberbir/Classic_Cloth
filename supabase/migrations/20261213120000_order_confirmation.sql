-- Delivery confirmation and paying again.
--
-- Delivered (or collected) is no longer the end: the customer is asked whether the
-- order reached them, and their "yes" completes it (received_at). Both "My orders"
-- and the dashboard then show it as completed.
--
-- When the store finds that a payment never arrived, it marks the order not paid
-- (payment_failed_at). The customer is told and asked to pay again; their new
-- payment details go back to the store to check, as at checkout.
--
-- Safe to run more than once.

alter table public.orders
  add column if not exists received_at timestamptz,
  add column if not exists payment_failed_at timestamptz;

-- Orders delivered before this: nobody is asked about them.
update public.orders set received_at = coalesce(fulfilled_at, updated_at, created_at)
  where status = 'fulfilled' and received_at is null;

-- The timeline trigger (order_timeline migration), with two more rules.
create or replace function public.stamp_order_status() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  if new.status is distinct from old.status then
    case new.status
      when 'paid' then new.paid_at := coalesce(new.paid_at, now());
      when 'shipped' then
        new.paid_at := coalesce(new.paid_at, now());
        new.shipped_at := coalesce(new.shipped_at, now());
      when 'fulfilled' then
        new.paid_at := coalesce(new.paid_at, now());
        new.shipped_at := coalesce(new.shipped_at, now());
        new.fulfilled_at := coalesce(new.fulfilled_at, now());
      when 'cancelled' then new.cancelled_at := coalesce(new.cancelled_at, now());
      else null;
    end case;
    -- Stepping back clears the later stamps, so the timeline stays truthful.
    if new.status = 'pending' then
      new.paid_at := null; new.shipped_at := null; new.fulfilled_at := null;
    elsif new.status = 'paid' then
      new.shipped_at := null; new.fulfilled_at := null;
    elsif new.status = 'shipped' then
      new.fulfilled_at := null;
    end if;
    if new.status <> 'cancelled' then new.cancelled_at := null; end if;
    -- Received only means something for a delivered order. A guest order has no
    -- account to confirm from: delivered completes it.
    if new.status <> 'fulfilled' then
      new.received_at := null;
    elsif new.user_id is null then
      new.received_at := coalesce(new.received_at, now());
    end if;
    -- Paid after all (or closed): no longer waiting for the customer to pay again.
    if new.status <> 'pending' then new.payment_failed_at := null; end if;
    new.updated_at := now();
  end if;
  return new;
end;
$fn$;

-- The customer confirms a delivered order reached them. Only their own, only once delivered.
create or replace function public.confirm_order_received(p_order uuid)
returns timestamptz
language plpgsql security definer set search_path = '' as $fn$
declare
  v_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Sign in to confirm your order.' using errcode = '42501';
  end if;
  update public.orders
    set received_at = coalesce(received_at, now()), updated_at = now()
    where id = p_order and user_id = auth.uid() and status = 'fulfilled'
    returning received_at into v_at;
  if v_at is null then
    raise exception 'This order is not waiting for you to confirm it.' using errcode = 'P0002';
  end if;
  return v_at;
end;
$fn$;

revoke all on function public.confirm_order_received(uuid) from public, anon;
grant execute on function public.confirm_order_received(uuid) to authenticated;

-- The customer pays again for an order the store marked not paid. Keeps only the
-- short, known payment fields (never card numbers), and what is due stays the
-- order's total: nothing sent here can change the price.
create or replace function public.retry_order_payment(p_order uuid, p_payment jsonb)
returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_order public.orders%rowtype;
  v_method text := p_payment ->> 'method';
  v_old jsonb;
begin
  if auth.uid() is null then
    raise exception 'Sign in to pay for your order.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_payment) is distinct from 'object' or coalesce(v_method, '') not in ('card', 'telebirr', 'cbe') then
    raise exception 'Choose how you would like to pay.' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order and user_id = auth.uid() for update;
  if not found or v_order.status <> 'pending' or v_order.payment_failed_at is null then
    raise exception 'This order is not waiting for a new payment.' using errcode = 'P0002';
  end if;

  v_old := v_order.shipping_address -> 'payment';
  if jsonb_typeof(v_old) is distinct from 'object' then v_old := '{}'::jsonb; end if;

  update public.orders
    set shipping_address = jsonb_set(coalesce(shipping_address, '{}'::jsonb), '{payment}',
          jsonb_strip_nulls(jsonb_build_object(
            'method', v_method,
            'provider', left(p_payment ->> 'provider', 40),
            'brand', left(p_payment ->> 'brand', 40),
            'last4', left(p_payment ->> 'last4', 4),
            'phone', left(p_payment ->> 'phone', 40),
            'option', left(p_payment ->> 'option', 40),
            'reference', left(p_payment ->> 'reference', 40)))
          || jsonb_build_object(
            'status', 'unpaid',
            'currency', case when v_method = 'card' then 'USD' else 'ETB' end,
            'amount_etb_cents', v_order.total_cents,
            'amount_usd_cents', coalesce((v_old ->> 'amount_usd_cents')::int, round(v_order.total_cents / 190.0)::int),
            'usd_rate', 190,
            'attempt', coalesce((v_old ->> 'attempt')::int, 1) + 1,
            'resubmitted_at', now())),
        payment_failed_at = null,
        updated_at = now()
    where id = p_order;
end;
$fn$;

revoke all on function public.retry_order_payment(uuid, jsonb) from public, anon;
grant execute on function public.retry_order_payment(uuid, jsonb) to authenticated;

-- Let the API see the new columns and functions straight away.
notify pgrst, 'reload schema';
