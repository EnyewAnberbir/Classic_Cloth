-- Order timeline: when each step happened.
--
-- The dashboard moves an order step by step: pending → paid → shipped (out for
-- delivery, or ready for pickup) → fulfilled (delivered or collected), or cancelled.
-- A trigger stamps the time of each step, whichever way the status changes, so the
-- admin and the customer's "My orders" page both show the dates.
--
-- Safe to run more than once.

alter table public.orders
  add column if not exists paid_at timestamptz,
  add column if not exists shipped_at timestamptz,
  add column if not exists fulfilled_at timestamptz,
  add column if not exists cancelled_at timestamptz;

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
    new.updated_at := now();
  end if;
  return new;
end;
$fn$;

drop trigger if exists orders_stamp_status on public.orders;
create trigger orders_stamp_status before update of status on public.orders
  for each row execute function public.stamp_order_status();

-- Orders that already moved on before this migration: use their last update.
update public.orders set paid_at = coalesce(paid_at, updated_at) where status in ('paid', 'shipped', 'fulfilled') and paid_at is null;
update public.orders set shipped_at = coalesce(shipped_at, updated_at) where status in ('shipped', 'fulfilled') and shipped_at is null;
update public.orders set fulfilled_at = coalesce(fulfilled_at, updated_at) where status = 'fulfilled' and fulfilled_at is null;
update public.orders set cancelled_at = coalesce(cancelled_at, updated_at) where status = 'cancelled' and cancelled_at is null;
