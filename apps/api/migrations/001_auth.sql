create table users (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique check (email = lower(email)),
  -- Null until the setup screen is done.
  username           text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  avatar_color       text not null default 'violet'
                     check (avatar_color in ('violet', 'green', 'blue', 'orange', 'pink', 'yellow')),
  coins              numeric not null default 10000 check (coins >= 0),
  adult_confirmed_at timestamptz,
  terms_accepted_at  timestamptz,
  terms_version      text,
  created_at         timestamptz not null default now(),
  deleted_at         timestamptz,
  -- Nobody trades under a name without having confirmed their age and agreed to the Terms.
  check (username is null or (adult_confirmed_at is not null
                              and terms_accepted_at is not null
                              and terms_version is not null))
);

create table otp_codes (
  id          bigint generated always as identity primary key,
  email       text not null check (email = lower(email)),
  code_hash   bytea not null,
  expires_at  timestamptz not null,
  attempts    int not null default 0,
  consumed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index otp_codes_email on otp_codes (email, id desc);
create index otp_codes_expires_at on otp_codes (expires_at);

create table refresh_tokens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users (id) on delete cascade,
  -- Every token that came from the same sign-in.
  family_id   uuid not null,
  token_hash  bytea not null unique,
  expires_at  timestamptz not null,
  revoked_at  timestamptz,
  -- Set when the token was swapped for a new one, null when it was revoked by a sign-out.
  replaced_by uuid references refresh_tokens (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index refresh_tokens_user on refresh_tokens (user_id);
create index refresh_tokens_family on refresh_tokens (family_id);
create index refresh_tokens_replaced_by on refresh_tokens (replaced_by);
