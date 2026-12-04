-- Each booking keeps the Styra fee rate it was made at, and where it came from.
-- MARKETPLACE: the customer found the business on Styra. OWN_LINK: the customer came through the
-- business's own Styra link and pays the business's lower own-link rate (settings.direct_commission_bps).
-- Additive and idempotent. Older bookings keep commission_bps null and settle as before
-- (the business's rate, else settings.commission_bps).

alter table styra.bookings add column if not exists source text not null default 'MARKETPLACE';
alter table styra.bookings add column if not exists commission_bps integer;

do $$ begin
  alter table styra.bookings add constraint bookings_source_check check (source in ('MARKETPLACE', 'OWN_LINK'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table styra.bookings add constraint bookings_commission_check check (commission_bps is null or commission_bps between 0 and 5000);
exception when duplicate_object then null; end $$;

insert into styra.settings (key, value) values ('direct_commission_bps', '500') on conflict (key) do nothing;

-- R9, extended: the fee rate and the source are frozen with the price once money is held.
create or replace function styra.freeze_held_booking() returns trigger
language plpgsql as $$
begin
  if old.escrow_state <> 'NONE' and (
       new.price_minor is distinct from old.price_minor
    or new.currency is distinct from old.currency
    or new.customer_id is distinct from old.customer_id
    or new.business_id is distinct from old.business_id
    or new.service_id is distinct from old.service_id
    or new.staff_id is distinct from old.staff_id
    or new.start_at is distinct from old.start_at
    or new.end_at is distinct from old.end_at
    or new.commission_bps is distinct from old.commission_bps
    or new.source is distinct from old.source) then
    raise exception 'booking % is frozen: price, fee and parties cannot change once payment is held', old.id
      using errcode = 'P0001';
  end if;
  return new;
end $$;
