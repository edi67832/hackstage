-- CreatorMatch Supabase Schema
-- Run in Supabase SQL Editor (or applied automatically via POSTGRES_URL_NON_POOLING).

create table if not exists public.app_meta (
  key text primary key,
  value text not null
);

create table if not exists public.users (
  id uuid primary key,
  username text unique not null,
  password_hash text not null,
  role text not null check (role in ('creator', 'business')),
  creator_id text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  token_hash text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user_id_idx on public.sessions(user_id);
create index if not exists sessions_expires_at_idx on public.sessions(expires_at);

create table if not exists public.creators (
  id text primary key,
  user_id uuid unique references public.users(id) on delete set null,
  listed boolean not null default false,
  name text not null,
  handle text not null,
  niche text not null default '',
  city text not null default '',
  country text not null default 'Romania',
  platforms jsonb not null default '[]'::jsonb,
  followers integer not null default 0,
  engagement double precision not null default 0,
  audience_age jsonb not null default '[18,30]'::jsonb,
  audience_interests jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  vibe jsonb not null default '[]'::jsonb,
  fee integer not null default 0,
  bio text not null default '',
  -- The character the creator made in the editor, as JSON (see src/data/looks.ts). Null: the one they started with.
  photo text
);
create index if not exists creators_listed_idx on public.creators(listed);

create table if not exists public.campaigns (
  id uuid primary key,
  business_id uuid not null references public.users(id) on delete cascade,
  brief jsonb not null,
  campaign jsonb not null,
  creator_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  revenue integer,
  demo boolean not null default false
);
create index if not exists campaigns_business_id_idx on public.campaigns(business_id, created_at desc);

create table if not exists public.offers (
  id uuid primary key,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  business_id uuid not null references public.users(id) on delete cascade,
  creator_id text not null references public.creators(id) on delete cascade,
  brand text not null,
  product text not null,
  offer jsonb not null,
  status text not null check (status in ('pending', 'accepted', 'declined', 'suggested')),
  note text not null default '',
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  seen_by_creator boolean not null default false,
  seen_by_business boolean not null default true,
  post jsonb,
  demo boolean not null default false
);
create index if not exists offers_campaign_id_idx on public.offers(campaign_id);
create index if not exists offers_business_id_idx on public.offers(business_id, created_at desc);
create index if not exists offers_creator_id_idx on public.offers(creator_id, created_at desc);

create table if not exists public.brief_submissions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.users(id) on delete cascade,
  raw_text text not null,
  parsed_brief jsonb not null,
  source text not null,
  created_at timestamptz not null default now()
);
create index if not exists brief_submissions_business_idx on public.brief_submissions(business_id, created_at desc);

create table if not exists public.ticket_orders (
  id text primary key,
  user_id uuid references public.users(id) on delete set null,
  event_id text not null,
  quantity integer not null check (quantity > 0),
  total_eur integer not null check (total_eur >= 0),
  purchased_at text not null,
  created_at timestamptz not null default now()
);
create index if not exists ticket_orders_event_id_idx on public.ticket_orders(event_id);
create index if not exists ticket_orders_user_id_idx on public.ticket_orders(user_id, created_at desc);

create table if not exists public.verified_artists (
  user_id uuid primary key references public.users(id) on delete cascade,
  artist_id text not null,
  name text not null,
  handle text not null,
  specialization text not null,
  setup text not null,
  city text not null,
  spotify_url text not null,
  spotify_listeners integer not null default 0,
  local_buzz text not null,
  demo_title text not null,
  vibe jsonb not null default '[]'::jsonb,
  interests jsonb not null default '[]'::jsonb,
  fee integer not null default 400,
  bio text not null default '',
  verified_at text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.scout_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_id text not null,
  pitch text not null,
  attached_profile jsonb not null,
  fit_score integer not null,
  scout_verdict text not null,
  scout_notes jsonb not null default '[]'::jsonb,
  offer_fee integer not null,
  status text not null check (status in ('requested', 'accepted', 'declined', 'suggested')),
  counter_note text,
  submitted_at text not null,
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);
create index if not exists scout_applications_user_idx on public.scout_applications(user_id, created_at desc);
create index if not exists scout_applications_event_status_idx on public.scout_applications(event_id, status);

create table if not exists public.slot_sponsorships (
  id uuid primary key default gen_random_uuid(),
  event_id text unique not null,
  business_id uuid not null references public.users(id) on delete cascade,
  brand_name text not null,
  product text not null,
  amount_eur integer not null check (amount_eur > 0),
  deliverable text not null,
  perk_code text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists slot_sponsorships_business_idx on public.slot_sponsorships(business_id, created_at desc);

create table if not exists public.opener_votes (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  ticket_id text unique not null references public.ticket_orders(id) on delete cascade,
  nominee_id text not null,
  nominee_name text not null,
  created_at timestamptz not null default now()
);
create index if not exists opener_votes_event_nominee_idx on public.opener_votes(event_id, nominee_id);

create table if not exists public.verification_requests (
  id text primary key,
  username text not null,
  email text not null,
  password_hash text not null,
  artist_name text not null,
  handle text not null,
  specialization text not null,
  setup text not null,
  city text not null,
  spotify_url text not null,
  spotify_listeners integer not null default 0,
  fee integer not null default 400,
  local_buzz text not null,
  demo_title text not null,
  bio text not null default '',
  vibe jsonb not null default '[]'::jsonb,
  interests jsonb not null default '[]'::jsonb,
  bot_report jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
-- One pending request per username.
create unique index if not exists verification_requests_pending_username_idx
  on public.verification_requests(username) where status = 'pending';

-- Enable Row Level Security on all tables.
alter table public.app_meta enable row level security;
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.creators enable row level security;
alter table public.campaigns enable row level security;
alter table public.offers enable row level security;
alter table public.brief_submissions enable row level security;
alter table public.ticket_orders enable row level security;
alter table public.verified_artists enable row level security;
alter table public.scout_applications enable row level security;
alter table public.slot_sponsorships enable row level security;
alter table public.opener_votes enable row level security;
alter table public.verification_requests enable row level security;
