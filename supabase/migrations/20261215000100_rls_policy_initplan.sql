-- Read the signed-in user's ID once per query instead of once per row.
-- Same rules as before, written in the form Supabase's performance advisor recognises:
-- ((select auth.jwt()) ->> 'sub') rather than (select auth.jwt() ->> 'sub').

alter policy "Customers read their own profile" on public.profiles
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id);

alter policy "Customers update their own profile" on public.profiles
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id)
  with check (((select auth.jwt()) ->> 'sub') = clerk_user_id);

alter policy "Customers read their own orders" on public.orders
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id);

alter policy "Customers read items of their own orders" on public.order_items
  using (
    order_id in (
      select o.id from public.orders o where o.clerk_user_id = ((select auth.jwt()) ->> 'sub')
    )
  );

alter policy "Customers read their own wishlist" on public.wishlist_items
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id);

alter policy "Customers add to their own wishlist" on public.wishlist_items
  with check (((select auth.jwt()) ->> 'sub') = clerk_user_id);

alter policy "Customers remove from their own wishlist" on public.wishlist_items
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id);

alter policy "Customers read their own sell requests" on public.sell_submissions
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id);
