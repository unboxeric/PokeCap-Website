-- Checkout function regression test. See README.md in this folder.
-- Uses two throwaway products so real stock is never touched.
create temp table _fn_results (n serial, test text, expected text, actual text);
do $$
declare
  p1 uuid; p8 uuid;
  j jsonb; j2 jsonb; r text; s int; rv int; ok boolean;
begin
  insert into public.products (slug,name,category,price_cents,cost_cents,stock,status) values ('zz-fn-a','Fn test A','singles',8400,5000,2,'active') returning id into p1;
  insert into public.products (slug,name,category,price_cents,cost_cents,stock,status) values ('zz-fn-b','Fn test B','singles',3400,2000,4,'active') returning id into p8;

  j := public.create_pending_order(jsonb_build_array(jsonb_build_object('product_id',p1,'quantity',2), jsonb_build_object('product_id',p8,'quantity',1)), 'user_fn_test', 'Buyer@Example.com');
  insert into _fn_results(test,expected,actual) values ('subtotal read from database prices', (8400*2+3400)::text, j->>'subtotal_cents');
  select stock, reserved into s, rv from public.products where id = p1;
  insert into _fn_results(test,expected,actual) values ('stock held (stock/reserved)', '2/2', s||'/'||rv);
  begin
    j2 := public.create_pending_order(jsonb_build_array(jsonb_build_object('product_id',p1,'quantity',1)));
    r := 'ALLOWED';
  exception when others then r := split_part(sqlerrm, ':', 1); end;
  insert into _fn_results(test,expected,actual) values ('second buyer blocked while held', 'insufficient_stock', r);
  select count(*) into s from public.orders o join public.order_items i on i.order_id = o.id where i.product_id = p1 and o.clerk_user_id is null;
  insert into _fn_results(test,expected,actual) values ('failed checkout leaves no order behind', '0', s::text);
  begin
    j2 := public.create_pending_order(jsonb_build_array(jsonb_build_object('product_id',p8,'quantity',99)));
    r := 'ALLOWED';
  exception when others then r := split_part(sqlerrm, ':', 1); end;
  insert into _fn_results(test,expected,actual) values ('over-limit quantity rejected', 'invalid_quantity', r);
  ok := public.release_order((j->>'order_id')::uuid, 'expired');
  select stock, reserved into s, rv from public.products where id = p1;
  insert into _fn_results(test,expected,actual) values ('release frees the hold (stock/reserved)', '2/0', s||'/'||rv);
  ok := public.release_order((j->>'order_id')::uuid, 'expired');
  insert into _fn_results(test,expected,actual) values ('releasing twice does nothing', 'false', ok::text);
  r := public.mark_order_paid((j->>'order_id')::uuid, 'pi_fn_test', null, 'Test Buyer', '{"country":"CA"}'::jsonb, 999, 0, 21199);
  select stock, reserved into s, rv from public.products where id = p1;
  insert into _fn_results(test,expected,actual) values ('late payment with stock still free', 'paid 0/0', r||' '||s||'/'||rv);
  r := public.mark_order_paid((j->>'order_id')::uuid);
  insert into _fn_results(test,expected,actual) values ('paying twice is ignored', 'already_paid', r);
  select stock into s from public.products where id = p1;
  insert into _fn_results(test,expected,actual) values ('stock not decremented twice', '0', s::text);
  j := public.create_pending_order(jsonb_build_array(jsonb_build_object('product_id',p8,'quantity',2)), 'user_fn_test');
  r := public.mark_order_paid((j->>'order_id')::uuid, 'pi_fn_test2');
  select stock, reserved into s, rv from public.products where id = p8;
  insert into _fn_results(test,expected,actual) values ('normal payment (stock 4, minus 1, minus 2)', 'paid 1/0', r||' '||s||'/'||rv);
  select total_cents into s from public.orders where id = (j->>'order_id')::uuid;
  insert into _fn_results(test,expected,actual) values ('order total', '6800', s::text);
  update public.products set stock = 1 where id = p1;
  j := public.create_pending_order(jsonb_build_array(jsonb_build_object('product_id',p1,'quantity',1)), 'user_fn_test');
  ok := public.release_order((j->>'order_id')::uuid, 'expired');
  update public.products set stock = 0 where id = p1;
  r := public.mark_order_paid((j->>'order_id')::uuid);
  insert into _fn_results(test,expected,actual) values ('late payment after item sold elsewhere is flagged', 'paid_needs_review', r);

  -- clean up
  delete from public.orders where clerk_user_id = 'user_fn_test';
  delete from public.products where id in (p1, p8);
  select count(*) into s from public.orders where clerk_user_id = 'user_fn_test';
  insert into _fn_results(test,expected,actual) values ('cleanup: test orders left', '0', s::text);
end $$;
select n, test, expected, actual, (expected = actual) as pass from _fn_results order by n;
