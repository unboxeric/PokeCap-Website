-- PokeCap is an information site with three forms (sell your cards, ask to buy
-- cards, contact). Nothing is listed, bought or paid for on the site, and
-- visitors never sign in. This migration removes the shop and customer-account
-- parts of the first schema and adds the "ask to buy" table.
--
-- After this migration every table is reachable ONLY by the server (the
-- service_role key). Row level security stays enabled with no policies, which
-- means the anon and authenticated roles can read and write nothing at all.

-- ---------------------------------------------------------------------------
-- 1. Remove the shop: checkout functions, orders, products, wishlists
-- ---------------------------------------------------------------------------
drop function if exists public.create_pending_order(jsonb, text, text, integer, integer);
drop function if exists public.release_order(uuid, public.order_status);
drop function if exists public.mark_order_paid(uuid, text, text, text, jsonb, integer, integer, integer);
drop function if exists public.release_expired_orders();

drop table if exists public.wishlist_items;
drop table if exists public.order_items;
drop table if exists public.orders;
drop table if exists public.stripe_events;
drop table if exists public.products;
drop table if exists public.profiles;
drop table if exists public.newsletter_subscribers;

drop type if exists public.order_status;
drop type if exists public.product_status;
drop type if exists public.product_category;
drop type if exists public.card_condition;

-- The product photo bucket is no longer used. Storage rows cannot be deleted
-- from SQL, so make it private here; it can be deleted in the dashboard.
update storage.buckets set public = false where id = 'product-images';

-- ---------------------------------------------------------------------------
-- 2. Sell requests and contact messages: no customer accounts any more
-- ---------------------------------------------------------------------------
drop policy if exists "Customers read their own sell requests" on public.sell_submissions;
revoke all on table public.sell_submissions from anon, authenticated;
drop index if exists public.sell_submissions_customer_idx;
alter table public.sell_submissions drop column if exists clerk_user_id;
alter table public.sell_submissions
  add constraint sell_submissions_admin_notes_length check (admin_notes is null or char_length(admin_notes) <= 4000);

revoke all on table public.contact_messages from anon, authenticated;
alter table public.contact_messages drop column if exists clerk_user_id;
alter table public.contact_messages drop column if exists order_number;

-- ---------------------------------------------------------------------------
-- 3. Buy requests: "I am looking for these cards"
-- ---------------------------------------------------------------------------
create type public.buy_request_status as enum ('new', 'reviewing', 'quote_sent', 'agreed', 'declined', 'completed');

create table public.buy_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 320),
  -- What kind of thing they want: a short key from src/lib/forms/options.ts.
  looking_for text not null check (char_length(looking_for) <= 40),
  -- The cards or products they are after, in their own words.
  wanted text not null check (char_length(wanted) between 1 and 4000),
  -- Optional short keys / free text from the form.
  condition_preference text check (char_length(condition_preference) <= 40),
  budget text check (char_length(budget) <= 120),
  status public.buy_request_status not null default 'new',
  -- Filled in by the owner in the admin area. Never shown to visitors.
  quote_cents integer check (quote_cents is null or quote_cents >= 0),
  admin_notes text check (admin_notes is null or char_length(admin_notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index buy_requests_status_idx on public.buy_requests (status, created_at desc);

create trigger buy_requests_set_updated_at
  before update on public.buy_requests
  for each row execute function private.set_updated_at();

alter table public.buy_requests enable row level security;
revoke all on table public.buy_requests from anon, authenticated;
grant select, insert, update, delete on table public.buy_requests to service_role;
