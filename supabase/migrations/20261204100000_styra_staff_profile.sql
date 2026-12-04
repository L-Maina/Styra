-- A profile per team member, shown where customers choose who does their service: a photo and a role
-- ("Barber", "Braider"). Additive and idempotent. photo_path is the storage object, so a replaced
-- photo's file can be removed.
alter table styra.staff add column if not exists photo_url text;
alter table styra.staff add column if not exists photo_path text;
alter table styra.staff add column if not exists title text;

do $$ begin
  alter table styra.staff add constraint staff_title_check check (title is null or char_length(title) between 1 and 40);
exception when duplicate_object then null; end $$;
