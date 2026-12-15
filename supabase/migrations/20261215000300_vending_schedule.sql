-- Vending schedule: the shows, markets and shops where PokeCap sets up a table.
-- The owner adds and edits these in the admin area; the public /schedule page
-- shows the published ones. Like every other table, it is reachable only by
-- the website's server: row level security is on, with no policies.
--
-- Note: public.buy_requests (from the previous migration) is not used by the
-- site at the moment. The "ask to buy cards" form is archived until PokeCap
-- decides to sell cards through the site; the empty, locked table is kept so
-- that switching it back on needs no database change.

create table public.vending_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  venue text check (char_length(venue) <= 160),
  city text check (char_length(city) <= 120),
  starts_on date not null,
  -- Null for a one-day event.
  ends_on date check (ends_on is null or ends_on >= starts_on),
  -- Free text such as "10am to 4pm", because every show words its hours differently.
  hours text check (char_length(hours) <= 120),
  details text check (char_length(details) <= 1000),
  -- Optional https link to the event's own page.
  link text check (char_length(link) <= 500 and link like 'https://%'),
  -- Drafts are visible in the admin area only.
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index vending_events_public_idx on public.vending_events (starts_on) where published;

create trigger vending_events_set_updated_at
  before update on public.vending_events
  for each row execute function private.set_updated_at();

alter table public.vending_events enable row level security;
revoke all on table public.vending_events from anon, authenticated;
grant select, insert, update, delete on table public.vending_events to service_role;
