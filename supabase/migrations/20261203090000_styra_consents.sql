-- Consent records: what someone agreed to, which version, when and from where. Append-only, so the
-- history can show what was accepted at any time; changing your mind adds a row, it never edits one.
-- Kept when an account is deleted (the user row is anonymised, not removed), as the record that
-- agreement was given. Additive and idempotent.

create table if not exists styra.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references styra.users (id),
  kind text not null,
  version text not null,
  granted boolean not null,
  source text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint consents_kind_check check (kind in ('TERMS', 'PRIVACY', 'MARKETING')),
  constraint consents_source_check check (source in ('WEB', 'APP')),
  constraint consents_version_len check (char_length(version) between 1 and 40),
  -- The terms and the privacy notice are agreed to; you stop agreeing by deleting the account.
  constraint consents_required_granted check (kind = 'MARKETING' or granted)
);
create index if not exists consents_user_kind_idx on styra.consents (user_id, kind, created_at desc);

drop trigger if exists consents_append_only on styra.consents;
create trigger consents_append_only before update or delete on styra.consents
  for each row execute function styra.forbid_change();

alter table styra.consents enable row level security;
