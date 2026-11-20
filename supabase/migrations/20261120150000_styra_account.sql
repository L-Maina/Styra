-- Account settings, password reset, rate limits, notifications and favourites. Additive and idempotent.

alter table styra.users add column if not exists notification_prefs jsonb not null default '{}'::jsonb;
alter table styra.users add column if not exists deleted_at timestamptz;

-- Password reset: the token is sent once and stored only as a SHA-256 hash; single use; 30 minutes.
create table if not exists styra.password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references styra.users (id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint password_resets_token_hash_key unique (token_hash)
);
create index if not exists password_resets_user_idx on styra.password_resets (user_id);

-- Fixed-window rate limits (sign-in, sign-up, password reset, messages). One row per key and window.
create table if not exists styra.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
create index if not exists rate_limits_window_idx on styra.rate_limits (window_start);

-- In-app notifications (the activity centre), written from the outbox.
create table if not exists styra.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references styra.users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_len check (char_length(title) between 1 and 200)
);
create index if not exists notifications_user_idx on styra.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on styra.notifications (user_id) where read_at is null;

-- Favourites: saved businesses.
create table if not exists styra.favourites (
  user_id uuid not null references styra.users (id) on delete cascade,
  business_id uuid not null references styra.businesses (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, business_id)
);
create index if not exists favourites_business_idx on styra.favourites (business_id);

alter table styra.password_resets enable row level security;
alter table styra.rate_limits enable row level security;
alter table styra.notifications enable row level security;
alter table styra.favourites enable row level security;
