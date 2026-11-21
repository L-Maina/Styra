-- Business verification (user decision 2026-11-21): the owner uploads an ID (and a business permit if
-- they have one) and pins the location; an admin reviews before the business goes live. Payouts need a
-- verified business. Documents live in a private bucket; only the owner and admins can open them.

alter table styra.businesses add column if not exists verification_status text not null default 'NONE';
alter table styra.businesses add column if not exists verified_at timestamptz;
alter table styra.businesses add column if not exists verification_note text;
do $$ begin
  alter table styra.businesses add constraint businesses_verification_status_check
    check (verification_status in ('NONE', 'SUBMITTED', 'VERIFIED', 'REJECTED'));
exception when duplicate_object then null; end $$;

create table if not exists styra.business_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references styra.businesses (id) on delete cascade,
  kind text not null,
  storage_path text not null,
  content_type text not null,
  created_at timestamptz not null default now(),
  constraint business_documents_kind_check check (kind in ('ID_FRONT', 'ID_BACK', 'PERMIT'))
);
-- One current document per kind; uploading again replaces it.
create unique index if not exists business_documents_one_per_kind on styra.business_documents (business_id, kind);
alter table styra.business_documents enable row level security;

-- Private bucket for documents (production). Never public.
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('business-documents', 'business-documents', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    on conflict (id) do nothing;
  end if;
end $$;
