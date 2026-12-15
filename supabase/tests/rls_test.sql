-- Row level security regression test. See README.md in this folder.
create temp table _rls_results (n int, who text, test text, expected text, actual text);
do $$
declare
  res jsonb := '[]'::jsonb;
  cnt int;
  active_products int;
  r text;
  o1 uuid := '11111111-1111-4111-8111-111111111111';
  o2 uuid := '22222222-2222-4222-8222-222222222222';
  p1 uuid;
begin
  select count(*) into active_products from public.products where status = 'active';
  select id into p1 from public.products where status = 'active' order by created_at limit 1;

  -- fixtures (as owner)
  insert into public.products (slug,name,category,price_cents,cost_cents,stock,status) values ('zz-rls-draft','RLS draft','singles',100,50,1,'draft');
  insert into public.orders (id, clerk_user_id, email, review_note) values (o1,'user_alice','a@example.com','internal'),(o2,'user_bob','b@example.com','internal');
  insert into public.order_items (order_id, product_name, product_slug, unit_price_cents, unit_cost_cents, quantity) values (o1,'x','x',100,50,1),(o2,'y','y',100,50,1);
  insert into public.profiles (clerk_user_id,email) values ('user_alice','a@example.com'),('user_bob','b@example.com');
  insert into public.contact_messages (name,email,message) values ('t','t@example.com','hello');
  insert into public.sell_submissions (clerk_user_id,name,email,collection_type,description,admin_notes) values ('user_bob','b','b@example.com','singles','desc','secret note');

  ---------------- anonymous visitor ----------------
  execute 'set local role anon';
  select count(*) into cnt from (select id from public.products) s;
  res := res || jsonb_build_object('who','anon','test','products visible (drafts hidden)','expected',active_products::text,'actual',cnt::text);
  begin execute 'select cost_cents from public.products limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','read product cost','expected','denied','actual',r);
  begin execute 'select stock from public.products limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','read raw stock','expected','denied','actual',r);
  begin execute 'select id from public.orders limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','read orders','expected','denied','actual',r);
  begin execute 'select id from public.contact_messages limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','read contact messages','expected','denied','actual',r);
  begin execute 'select clerk_user_id from public.profiles limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','read profiles','expected','denied','actual',r);
  begin execute 'insert into public.products (slug,name,category,price_cents) values (''zz-hack'',''h'',''singles'',1)'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','insert product','expected','denied','actual',r);
  begin execute 'update public.products set price_cents = 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','change prices','expected','denied','actual',r);
  begin execute 'insert into public.newsletter_subscribers (email) values (''x@example.com'')'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','insert newsletter row directly','expected','denied','actual',r);
  begin perform public.release_expired_orders(); r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','anon','test','call checkout function','expected','denied','actual',r);
  execute 'reset role';

  ---------------- signed-in customer "alice" ----------------
  perform set_config('request.jwt.claims', '{"sub":"user_alice","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into cnt from (select id from public.orders) s;
  res := res || jsonb_build_object('who','alice','test','orders visible (only her own)','expected','1','actual',cnt::text);
  select count(*) into cnt from (select id from public.orders where clerk_user_id = 'user_bob') s;
  res := res || jsonb_build_object('who','alice','test','bob''s orders visible','expected','0','actual',cnt::text);
  select count(*) into cnt from (select id from public.order_items) s;
  res := res || jsonb_build_object('who','alice','test','order items visible (only her own)','expected','1','actual',cnt::text);
  begin execute 'select review_note from public.orders limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','read internal review note','expected','denied','actual',r);
  begin execute 'select unit_cost_cents from public.order_items limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','read unit cost','expected','denied','actual',r);
  select count(*) into cnt from public.profiles;
  res := res || jsonb_build_object('who','alice','test','profiles visible (only her own)','expected','1','actual',cnt::text);
  update public.profiles set display_name = 'hacked' where clerk_user_id = 'user_bob';
  get diagnostics cnt = row_count;
  res := res || jsonb_build_object('who','alice','test','rows changed editing bob''s profile','expected','0','actual',cnt::text);
  update public.profiles set display_name = 'Alice' where clerk_user_id = 'user_alice';
  get diagnostics cnt = row_count;
  res := res || jsonb_build_object('who','alice','test','rows changed editing her own profile','expected','1','actual',cnt::text);
  begin execute 'update public.profiles set email = ''evil@example.com'' where clerk_user_id = ''user_alice'''; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','change her stored email column','expected','denied','actual',r);
  begin execute format('insert into public.wishlist_items (product_id) values (%L)', p1); r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','add to her own wishlist','expected','ALLOWED','actual',r);
  begin execute format('insert into public.wishlist_items (clerk_user_id, product_id) values (''user_bob'', %L)', p1); r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','add to bob''s wishlist','expected','denied','actual',r);
  begin execute 'insert into public.orders (clerk_user_id) values (''user_alice'')'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','create an order directly','expected','denied','actual',r);
  begin execute 'update public.orders set status = ''paid'''; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','mark an order paid directly','expected','denied','actual',r);
  begin perform public.mark_order_paid(o1); r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','call mark_order_paid','expected','denied','actual',r);
  select count(*) into cnt from (select id from public.sell_submissions) s;
  res := res || jsonb_build_object('who','alice','test','bob''s sell requests visible','expected','0','actual',cnt::text);
  begin execute 'select admin_notes from public.sell_submissions limit 1'; r := 'ALLOWED'; exception when insufficient_privilege then r := 'denied'; end;
  res := res || jsonb_build_object('who','alice','test','read admin notes','expected','denied','actual',r);
  select count(*) into cnt from (select id from public.products) s;
  res := res || jsonb_build_object('who','alice','test','products visible (drafts hidden)','expected',active_products::text,'actual',cnt::text);
  execute 'reset role';

  -- clean up fixtures
  delete from public.wishlist_items where clerk_user_id in ('user_alice','user_bob');
  delete from public.orders where id in (o1,o2);
  delete from public.profiles where clerk_user_id in ('user_alice','user_bob');
  delete from public.contact_messages where email = 't@example.com';
  delete from public.sell_submissions where clerk_user_id = 'user_bob';
  delete from public.products where slug = 'zz-rls-draft';

  insert into _rls_results
  select row_number() over (), x->>'who', x->>'test', x->>'expected', x->>'actual' from jsonb_array_elements(res) x;
end $$;
select n, who, test, expected, actual, (expected = actual) as pass from _rls_results order by n;
