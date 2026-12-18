-- Database lock-down test. See README.md in this folder.
-- Every table is for the server only: a visitor's browser key ("anon") and a
-- signed-in key ("authenticated") must be able to read and write NOTHING.
create temp table _rls_results (n int, who text, test text, expected text, actual text);
do $$
declare
  res jsonb := '[]'::jsonb;
  r text;
  t text;
  who text;
  cnt int;
begin
  -- fixtures (as owner)
  insert into public.contact_messages (name, email, message) values ('zz-test', 'zz-test@example.com', 'hello');
  insert into public.sell_submissions (name, email, collection_type, description, admin_notes)
    values ('zz-test', 'zz-test@example.com', 'singles', 'desc', 'private note');
  insert into public.buy_requests (name, email, looking_for, wanted, admin_notes)
    values ('zz-test', 'zz-test@example.com', 'singles', 'a card', 'private note');
  insert into public.vending_events (title, starts_on, published) values ('zz-test event', date '2099-01-01', true);

  -- every table in the public schema must have row level security switched on
  select count(*) into cnt from pg_tables where schemaname = 'public' and not rowsecurity;
  res := res || jsonb_build_object('who', 'database', 'test', 'tables without row level security', 'expected', '0', 'actual', cnt::text);
  select count(*) into cnt from pg_policies where schemaname = 'public';
  res := res || jsonb_build_object('who', 'database', 'test', 'policies that open a table to visitors', 'expected', '0', 'actual', cnt::text);

  foreach who in array array['anon', 'authenticated'] loop
    if who = 'authenticated' then
      perform set_config('request.jwt.claims', '{"sub":"user_test","role":"authenticated"}', true);
    end if;
    execute format('set local role %I', who);
    foreach t in array array['contact_messages', 'sell_submissions', 'buy_requests', 'vending_events'] loop
      begin execute format('select id from public.%I limit 1', t); r := 'ALLOWED';
      exception when insufficient_privilege then r := 'denied'; end;
      res := res || jsonb_build_object('who', who, 'test', 'read ' || t, 'expected', 'denied', 'actual', r);
      begin execute format('update public.%I set id = id', t); r := 'ALLOWED';
      exception when insufficient_privilege then r := 'denied'; end;
      res := res || jsonb_build_object('who', who, 'test', 'change ' || t, 'expected', 'denied', 'actual', r);
      begin execute format('delete from public.%I', t); r := 'ALLOWED';
      exception when insufficient_privilege then r := 'denied'; end;
      res := res || jsonb_build_object('who', who, 'test', 'delete from ' || t, 'expected', 'denied', 'actual', r);
    end loop;
    begin execute 'insert into public.contact_messages (name, email, message) values (''x'', ''x@example.com'', ''x'')'; r := 'ALLOWED';
    exception when insufficient_privilege then r := 'denied'; end;
    res := res || jsonb_build_object('who', who, 'test', 'insert a contact message directly', 'expected', 'denied', 'actual', r);
    begin execute 'insert into public.sell_submissions (name, email, collection_type, description) values (''x'', ''x@example.com'', ''singles'', ''x'')'; r := 'ALLOWED';
    exception when insufficient_privilege then r := 'denied'; end;
    res := res || jsonb_build_object('who', who, 'test', 'insert a sell request directly', 'expected', 'denied', 'actual', r);
    begin execute 'insert into public.buy_requests (name, email, looking_for, wanted) values (''x'', ''x@example.com'', ''singles'', ''x'')'; r := 'ALLOWED';
    exception when insufficient_privilege then r := 'denied'; end;
    res := res || jsonb_build_object('who', who, 'test', 'insert a buy request directly', 'expected', 'denied', 'actual', r);
    begin execute 'insert into public.vending_events (title, starts_on, published) values (''x'', date ''2099-01-02'', true)'; r := 'ALLOWED';
    exception when insufficient_privilege then r := 'denied'; end;
    res := res || jsonb_build_object('who', who, 'test', 'add a schedule date directly', 'expected', 'denied', 'actual', r);
    execute 'reset role';
  end loop;

  -- the database itself refuses over-long text, whatever the website sends
  begin
    insert into public.buy_requests (name, email, looking_for, wanted) values ('zz-test', 'zz-test@example.com', 'singles', repeat('x', 4001));
    r := 'ALLOWED';
  exception when check_violation then r := 'refused'; end;
  res := res || jsonb_build_object('who', 'database', 'test', 'over-long buy request text', 'expected', 'refused', 'actual', r);
  begin
    update public.sell_submissions set offer_cents = -1 where email = 'zz-test@example.com';
    r := 'ALLOWED';
  exception when check_violation then r := 'refused'; end;
  res := res || jsonb_build_object('who', 'database', 'test', 'negative offer amount', 'expected', 'refused', 'actual', r);

  begin
    update public.vending_events set ends_on = date '2098-12-31' where title = 'zz-test event';
    r := 'ALLOWED';
  exception when check_violation then r := 'refused'; end;
  res := res || jsonb_build_object('who', 'database', 'test', 'event that ends before it starts', 'expected', 'refused', 'actual', r);
  begin
    update public.vending_events set link = 'javascript:alert(1)' where title = 'zz-test event';
    r := 'ALLOWED';
  exception when check_violation then r := 'refused'; end;
  res := res || jsonb_build_object('who', 'database', 'test', 'event link that is not https', 'expected', 'refused', 'actual', r);

  -- clean up fixtures
  delete from public.vending_events where title = 'zz-test event';
  delete from public.contact_messages where email = 'zz-test@example.com';
  delete from public.sell_submissions where email = 'zz-test@example.com';
  delete from public.buy_requests where email = 'zz-test@example.com';

  insert into _rls_results
  select row_number() over (), x->>'who', x->>'test', x->>'expected', x->>'actual' from jsonb_array_elements(res) x;
end $$;
select n, who, test, expected, actual, (expected = actual) as pass from _rls_results order by n;
