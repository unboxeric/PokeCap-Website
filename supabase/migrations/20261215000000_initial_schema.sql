-- PokeCap initial schema
--
-- Security model
--   * Row level security is enabled on EVERY table.
--   * The browser never talks to the database directly. The Next.js server does,
--     in three ways:
--       1. anonymous role (publishable key)  -> can only read ACTIVE products
--       2. authenticated role (Clerk session token, via Supabase third-party auth)
--          -> can only touch rows whose clerk_user_id matches the token's "sub"
--       3. service role (secret key, server only) -> trusted writes: orders,
--          stock, form intake, admin. Bypasses RLS, so it is only used after the
--          server has validated input and authorised the caller.
--   * Table privileges are granted explicitly; nothing is reachable by default.
--   * Clerk user IDs are text ("user_..."), so policies compare against
--     auth.jwt()->>'sub' and never use auth.uid() (which casts to uuid).

-- ---------------------------------------------------------------------------
-- Hardening: new objects in public get no automatic API privileges.
-- ---------------------------------------------------------------------------
alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke usage, select on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from public;

create extension if not exists pg_trgm with schema extensions;

-- A schema that is NOT exposed through the Data API, for internal helpers.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.product_category as enum ('singles', 'sealed', 'graded', 'accessories');
create type public.card_condition as enum ('NM', 'LP', 'MP', 'HP', 'DMG');
create type public.product_status as enum ('draft', 'active', 'archived');
create type public.order_status as enum ('pending', 'paid', 'shipped', 'delivered', 'cancelled', 'expired', 'refunded');
create type public.message_status as enum ('new', 'read', 'archived');
create type public.submission_status as enum ('new', 'reviewing', 'offer_sent', 'accepted', 'declined', 'completed');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 96),
  name text not null check (char_length(name) between 1 and 160),
  category public.product_category not null,
  description text not null default '' check (char_length(description) <= 4000),
  set_name text check (char_length(set_name) <= 120),
  card_number text check (char_length(card_number) <= 24),
  rarity text check (char_length(rarity) <= 80),
  condition public.card_condition,
  finish text check (char_length(finish) <= 40),
  language text not null default 'English' check (char_length(language) <= 40),
  grading_company text check (char_length(grading_company) <= 12),
  grade numeric(3, 1) check (grade between 1 and 10),
  cert_number text check (char_length(cert_number) <= 40),
  element text not null default 'colorless' check (
    element in ('fire', 'water', 'grass', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'dragon', 'colorless')
  ),
  price_cents integer not null check (price_cents >= 0 and price_cents <= 100000000),
  compare_at_cents integer check (compare_at_cents is null or compare_at_cents >= 0),
  -- what the shop paid for one unit; private, used for the profit report
  cost_cents integer check (cost_cents is null or cost_cents >= 0),
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  stock integer not null default 0 check (stock >= 0),
  -- units held by open (unpaid) checkouts
  reserved integer not null default 0 check (reserved >= 0),
  available integer generated always as (stock - reserved) stored,
  image_urls text[] not null default '{}' check (cardinality(image_urls) <= 12),
  featured boolean not null default false,
  status public.product_status not null default 'draft',
  search_text text generated always as (
    lower(name || ' ' || coalesce(set_name, '') || ' ' || coalesce(card_number, '') || ' ' || coalesce(rarity, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_reserved_within_stock check (reserved <= stock),
  constraint products_graded_has_grade check (grading_company is null or grade is not null)
);

comment on table public.products is 'Catalogue listings. Public can read rows with status = active only.';
comment on column public.products.reserved is 'Units held by pending checkouts; released on payment, expiry or cancel.';

create index products_storefront_idx on public.products (status, category, created_at desc);
create index products_featured_idx on public.products (created_at desc) where featured and status = 'active';
create index products_set_idx on public.products (set_name) where status = 'active';
create index products_price_idx on public.products (price_cents) where status = 'active';
create index products_search_idx on public.products using gin (search_text extensions.gin_trgm_ops);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function private.set_updated_at();

alter table public.products enable row level security;

-- Shoppers get the storefront columns only. Cost, raw stock and holds stay private,
-- so "select *" from the browser-facing roles is refused outright.
grant select (
  id, slug, name, category, description, set_name, card_number, rarity, condition, finish, language,
  grading_company, grade, cert_number, element, price_cents, compare_at_cents, currency, available,
  image_urls, featured, status, search_text, created_at
) on table public.products to anon, authenticated;
grant select, insert, update, delete on table public.products to service_role;

create policy "Anyone can read active products"
  on public.products for select
  to anon, authenticated
  using (status = 'active');

-- ---------------------------------------------------------------------------
-- profiles (one per Clerk user; created by the Clerk webhook)
-- ---------------------------------------------------------------------------
create table public.profiles (
  clerk_user_id text primary key check (char_length(clerk_user_id) between 5 and 64),
  email text check (char_length(email) <= 320),
  display_name text check (char_length(display_name) <= 80),
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;

grant select on table public.profiles to authenticated;
-- Customers may only edit these two columns of their own row.
grant update (display_name, marketing_opt_in) on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

create policy "Customers read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

create policy "Customers update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id)
  with check ((select auth.jwt() ->> 'sub') = clerk_user_id);

-- ---------------------------------------------------------------------------
-- orders and order_items (written only by the server with the secret key)
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default ('PC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  clerk_user_id text check (char_length(clerk_user_id) <= 64),
  email text check (char_length(email) <= 320),
  status public.order_status not null default 'pending',
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  shipping_name text check (char_length(shipping_name) <= 200),
  shipping_address jsonb,
  tracking_number text check (char_length(tracking_number) <= 80),
  tracking_url text check (char_length(tracking_url) <= 500),
  -- set when a payment arrives after its stock hold was released
  needs_review boolean not null default false,
  review_note text,
  expires_at timestamptz,
  paid_at timestamptz,
  shipped_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_customer_idx on public.orders (clerk_user_id, created_at desc) where clerk_user_id is not null;
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_pending_expiry_idx on public.orders (expires_at) where status = 'pending';

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function private.set_updated_at();

alter table public.orders enable row level security;

-- Customers see the customer-facing columns of their own orders (not internal review notes).
grant select (
  id, order_number, clerk_user_id, email, status, currency, subtotal_cents, shipping_cents, tax_cents,
  total_cents, shipping_name, shipping_address, tracking_number, tracking_url, paid_at, shipped_at,
  created_at, updated_at
) on table public.orders to authenticated;
grant select, insert, update, delete on table public.orders to service_role;

create policy "Customers read their own orders"
  on public.orders for select
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  -- snapshots, so an order still reads correctly if the listing changes later
  product_name text not null,
  product_slug text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  -- cost at the time of sale; private, used for the profit report
  unit_cost_cents integer check (unit_cost_cents is null or unit_cost_cents >= 0),
  quantity integer not null check (quantity between 1 and 99),
  created_at timestamptz not null default now()
);

create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

alter table public.order_items enable row level security;

grant select (id, order_id, product_id, product_name, product_slug, unit_price_cents, quantity, created_at)
  on table public.order_items to authenticated;
grant select, insert, update, delete on table public.order_items to service_role;

create policy "Customers read items of their own orders"
  on public.order_items for select
  to authenticated
  using (
    order_id in (
      select o.id from public.orders o where o.clerk_user_id = (select auth.jwt() ->> 'sub')
    )
  );

-- ---------------------------------------------------------------------------
-- wishlist_items (customers manage their own)
-- ---------------------------------------------------------------------------
create table public.wishlist_items (
  clerk_user_id text not null default (auth.jwt() ->> 'sub') check (char_length(clerk_user_id) between 5 and 64),
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (clerk_user_id, product_id)
);

create index wishlist_items_product_idx on public.wishlist_items (product_id);

alter table public.wishlist_items enable row level security;

grant select, insert, delete on table public.wishlist_items to authenticated;
grant select, insert, update, delete on table public.wishlist_items to service_role;

create policy "Customers read their own wishlist"
  on public.wishlist_items for select
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

create policy "Customers add to their own wishlist"
  on public.wishlist_items for insert
  to authenticated
  with check ((select auth.jwt() ->> 'sub') = clerk_user_id);

create policy "Customers remove from their own wishlist"
  on public.wishlist_items for delete
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

-- ---------------------------------------------------------------------------
-- sell_submissions ("sell us your cards" requests)
-- ---------------------------------------------------------------------------
create table public.sell_submissions (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text check (char_length(clerk_user_id) <= 64),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 320),
  collection_type text not null check (char_length(collection_type) <= 40),
  estimated_count integer check (estimated_count between 1 and 1000000),
  description text not null check (char_length(description) between 1 and 4000),
  photo_links text check (char_length(photo_links) <= 1000),
  preferred_payout text check (char_length(preferred_payout) <= 40),
  status public.submission_status not null default 'new',
  offer_cents integer check (offer_cents is null or offer_cents >= 0),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index sell_submissions_customer_idx on public.sell_submissions (clerk_user_id, created_at desc)
  where clerk_user_id is not null;
create index sell_submissions_status_idx on public.sell_submissions (status, created_at desc);

create trigger sell_submissions_set_updated_at
  before update on public.sell_submissions
  for each row execute function private.set_updated_at();

alter table public.sell_submissions enable row level security;

-- Customers can see the public-facing columns of their own requests (never admin_notes).
grant select (id, clerk_user_id, name, email, collection_type, estimated_count, description, photo_links,
              preferred_payout, status, offer_cents, created_at, updated_at)
  on table public.sell_submissions to authenticated;
grant select, insert, update, delete on table public.sell_submissions to service_role;

create policy "Customers read their own sell requests"
  on public.sell_submissions for select
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

-- ---------------------------------------------------------------------------
-- contact_messages, newsletter_subscribers, stripe_events
-- RLS on, no policies, no grants to anon/authenticated: server-only tables.
-- ---------------------------------------------------------------------------
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text check (char_length(clerk_user_id) <= 64),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 320),
  topic text not null default 'general' check (char_length(topic) <= 40),
  order_number text check (char_length(order_number) <= 24),
  message text not null check (char_length(message) between 1 and 4000),
  status public.message_status not null default 'new',
  created_at timestamptz not null default now()
);

create index contact_messages_status_idx on public.contact_messages (status, created_at desc);

alter table public.contact_messages enable row level security;
grant select, insert, update, delete on table public.contact_messages to service_role;

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 320 and email = lower(email)),
  source text not null default 'footer' check (char_length(source) <= 40),
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  constraint newsletter_subscribers_email_key unique (email)
);

alter table public.newsletter_subscribers enable row level security;
grant select, insert, update, delete on table public.newsletter_subscribers to service_role;

-- Stripe webhook idempotency: one row per processed event ID.
create table public.stripe_events (
  id text primary key check (char_length(id) <= 255),
  type text not null,
  processed_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
grant select, insert, update, delete on table public.stripe_events to service_role;

-- ---------------------------------------------------------------------------
-- Checkout functions. SECURITY INVOKER and executable by service_role only, so
-- they can never be called from a browser through /rest/v1/rpc.
-- ---------------------------------------------------------------------------

-- Creates a pending order and holds stock for it, atomically. Prices are read
-- from the products table here: the caller only says WHAT and HOW MANY.
create or replace function public.create_pending_order(
  p_items jsonb,
  p_clerk_user_id text default null,
  p_email text default null,
  p_reservation_minutes integer default 30,
  p_max_per_line integer default 12
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_subtotal bigint := 0;
  v_currency text;
  v_line record;
  v_product public.products%rowtype;
  v_lines jsonb := '[]'::jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'cart_too_large' using errcode = 'P0001';
  end if;

  insert into public.orders (clerk_user_id, email, status, expires_at)
  values (
    nullif(p_clerk_user_id, ''),
    nullif(lower(p_email), ''),
    'pending',
    now() + make_interval(mins => greatest(5, least(p_reservation_minutes, 1440)))
  )
  returning id, order_number into v_order_id, v_order_number;

  -- Ordered by product ID so concurrent checkouts lock rows in the same order.
  for v_line in
    select (item ->> 'product_id')::uuid as product_id,
           sum((item ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as item
    group by 1
    order by 1
  loop
    if v_line.quantity is null or v_line.quantity < 1 or v_line.quantity > p_max_per_line then
      raise exception 'invalid_quantity:%', v_line.product_id using errcode = 'P0001';
    end if;

    update public.products
       set reserved = reserved + v_line.quantity
     where id = v_line.product_id
       and status = 'active'
       and stock - reserved >= v_line.quantity
    returning * into v_product;

    if not found then
      raise exception 'insufficient_stock:%', v_line.product_id using errcode = 'P0001';
    end if;

    if v_currency is null then
      v_currency := v_product.currency;
    elsif v_currency <> v_product.currency then
      raise exception 'mixed_currency' using errcode = 'P0001';
    end if;

    insert into public.order_items
      (order_id, product_id, product_name, product_slug, unit_price_cents, unit_cost_cents, quantity)
    values
      (v_order_id, v_product.id, v_product.name, v_product.slug, v_product.price_cents, v_product.cost_cents,
       v_line.quantity);

    v_subtotal := v_subtotal + v_product.price_cents::bigint * v_line.quantity;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'name', v_product.name,
      'slug', v_product.slug,
      'category', v_product.category,
      'set_name', v_product.set_name,
      'card_number', v_product.card_number,
      'image_url', v_product.image_urls[1],
      'unit_price_cents', v_product.price_cents,
      'quantity', v_line.quantity
    );
  end loop;

  if v_subtotal > 2000000000 then
    raise exception 'order_too_large' using errcode = 'P0001';
  end if;

  update public.orders
     set subtotal_cents = v_subtotal, total_cents = v_subtotal, currency = v_currency
   where id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'currency', v_currency,
    'subtotal_cents', v_subtotal,
    'items', v_lines
  );
end;
$$;

-- Releases the stock held by a pending order (checkout expired or was abandoned).
create or replace function public.release_order(p_order_id uuid, p_status public.order_status default 'expired')
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status public.order_status;
  v_item record;
begin
  if p_status not in ('expired', 'cancelled') then
    raise exception 'invalid_release_status' using errcode = 'P0001';
  end if;

  select status into v_status from public.orders where id = p_order_id for update;
  if not found or v_status <> 'pending' then
    return false;
  end if;

  for v_item in
    select product_id, quantity from public.order_items
    where order_id = p_order_id and product_id is not null
    order by product_id
  loop
    update public.products
       set reserved = greatest(reserved - v_item.quantity, 0)
     where id = v_item.product_id;
  end loop;

  update public.orders set status = p_status where id = p_order_id;
  return true;
end;
$$;

-- Marks an order paid and turns its stock hold into a real stock decrement.
-- Idempotent: calling it again for a paid order changes nothing.
create or replace function public.mark_order_paid(
  p_order_id uuid,
  p_payment_intent_id text default null,
  p_email text default null,
  p_shipping_name text default null,
  p_shipping_address jsonb default null,
  p_shipping_cents integer default 0,
  p_tax_cents integer default 0,
  p_total_cents integer default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_free integer;
  v_oversold boolean := false;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    return 'not_found';
  end if;
  if v_order.status in ('paid', 'shipped', 'delivered', 'refunded') then
    return 'already_paid';
  end if;

  for v_item in
    select product_id, quantity from public.order_items
    where order_id = p_order_id and product_id is not null
    order by product_id
  loop
    if v_order.status = 'pending' then
      -- Normal path: the hold becomes a sale.
      update public.products
         set stock = greatest(stock - v_item.quantity, 0),
             reserved = greatest(reserved - v_item.quantity, 0)
       where id = v_item.product_id;
    else
      -- Late payment: the hold was already released, so take whatever is still free.
      select stock - reserved into v_free from public.products where id = v_item.product_id for update;
      if v_free is null or v_free < v_item.quantity then
        v_oversold := true;
      end if;
      update public.products
         set stock = stock - least(v_item.quantity, greatest(coalesce(v_free, 0), 0))
       where id = v_item.product_id;
    end if;
  end loop;

  update public.orders
     set status = 'paid',
         paid_at = now(),
         stripe_payment_intent_id = coalesce(p_payment_intent_id, stripe_payment_intent_id),
         email = coalesce(nullif(lower(p_email), ''), email),
         shipping_name = coalesce(p_shipping_name, shipping_name),
         shipping_address = coalesce(p_shipping_address, shipping_address),
         shipping_cents = coalesce(p_shipping_cents, 0),
         tax_cents = coalesce(p_tax_cents, 0),
         total_cents = coalesce(p_total_cents, subtotal_cents + coalesce(p_shipping_cents, 0) + coalesce(p_tax_cents, 0)),
         needs_review = v_oversold,
         review_note = case when v_oversold
           then 'Paid after the stock hold expired and at least one item was no longer available. Contact the customer.'
           else review_note end
   where id = p_order_id;

  return case when v_oversold then 'paid_needs_review' else 'paid' end;
end;
$$;

-- Safety net for checkouts whose "expired" webhook never arrived.
create or replace function public.release_expired_orders()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order record;
  v_count integer := 0;
begin
  for v_order in
    select id from public.orders
    where status = 'pending' and expires_at < now() - interval '10 minutes'
    order by expires_at
    limit 500
  loop
    if public.release_order(v_order.id, 'expired') then
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.create_pending_order(jsonb, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.release_order(uuid, public.order_status) from public, anon, authenticated;
revoke all on function public.mark_order_paid(uuid, text, text, text, jsonb, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.release_expired_orders() from public, anon, authenticated;

grant execute on function public.create_pending_order(jsonb, text, text, integer, integer) to service_role;
grant execute on function public.release_order(uuid, public.order_status) to service_role;
grant execute on function public.mark_order_paid(uuid, text, text, text, jsonb, integer, integer, integer) to service_role;
grant execute on function public.release_expired_orders() to service_role;

-- ---------------------------------------------------------------------------
-- Product photos: a public-read storage bucket. Uploads happen on the server
-- with the secret key (admin area), so no storage policies are needed.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;
