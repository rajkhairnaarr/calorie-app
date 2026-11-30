-- Any failed assertion raises and stops psql (ON_ERROR_STOP).
create schema test;
grant usage on schema test to anon, authenticated;

create function test.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', label; end if;
end $$;

-- the statement must fail with exactly this SQLSTATE
create function test.fails(stmt text, code text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlstate = code then return; end if;
    raise exception 'FAIL: expected %, got % (%): %', code, sqlstate, sqlerrm, stmt;
  end;
  raise exception 'FAIL: expected %, but succeeded: %', code, stmt;
end $$;

-- the statement must run and touch no rows
create function test.none(stmt text) returns void language plpgsql as $$
declare n bigint;
begin
  execute stmt;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: touched % rows: %', n, stmt; end if;
end $$;

insert into auth.users values ('aaaaaaaa-0000-0000-0000-000000000000'), ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.foods (id, user_id, name, kcal, protein, carbs, fat, default_g, units, source)
  values ('test-seed-food', null, 'seed', 280, 9.5, 50, 3, 40, '{"roti": 40}', 'estimate');
insert into public.food_aliases (id, user_id, food_id, alias) values ('test-seed-alias', null, 'test-seed-food', 'chapati');

-- Each user writes every table the way the client does: no user_id, app edge values.
-- p = a one-hex-digit prefix that keeps A's and B's ids apart
create function test.write_all(p text) returns void language plpgsql as $$
declare id uuid := (repeat(p, 8) || '-1111-1111-1111-111111111111')::uuid;
begin
  insert into public.profiles values (auth.uid(), 'n', 'male', 28.5, 170.5, 70, 70, 'maintain', 0.45, 1.375, 1.6, 'steady', '{0,3,5}');
  insert into public.targets (id, effective_from, pattern, high_days, steady, high, low)
    values (id, '2026-11-30', 'cycling', '{0}', '{}', '{}', '{}');
  insert into public.foods (id, name, kcal, protein, carbs, fat, default_g, units, source)
    values (p || '-food', 'mine', 0, 0, 0, 0, 100, '{}', 'user');
  insert into public.food_aliases (id, food_id, alias) values (p || '-alias', p || '-food', 'x');
  insert into public.food_aliases (id, food_id, alias) values (p || '-seed-alias', 'test-seed-food', 'y');
  insert into public.log_entries (id, local_date, meal, raw_text, created_at) values (id, '2026-11-30', 'lunch', 'dal', now());
  insert into public.log_items (id, entry_id, food_id, name, qty, unit, grams, kcal, protein, carbs, fat, source, guessed, position)
    values (id, id, null, 'dal', 0.25, '', 0.5, 0, 0, 0, 0, 'parsed', true, 0);
  insert into public.edit_events (id, entry_id, before, after, created_at) values (id, id, '[{}]', '[]', now());
  insert into public.weight_logs (id, local_date, kg) values (id, '2026-11-30', 70.1);
  insert into public.parse_misses (id, phrase, created_at) values (id, repeat('x', 200), now());
end $$;

set role authenticated;
set request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000000';
select test.write_all('b');
set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000000';
select test.write_all('a');

reset role;
-- seed rows per table: the fixtures plus whatever seed.sql loaded
create table test.seeds as
  select 'foods' as t, count(*) as n from public.foods where user_id is null
  union all select 'food_aliases', count(*) from public.food_aliases where user_id is null;
grant select on test.seeds to authenticated;

-- snapshot of everything B owns plus the seed rows, taken as superuser
create function test.snapshot() returns jsonb language plpgsql as $$
declare t text; part jsonb; result jsonb := '{}';
begin
  foreach t in array array['profiles','targets','foods','food_aliases','log_entries','log_items','edit_events','weight_logs','parse_misses'] loop
    execute format(
      'select jsonb_agg(to_jsonb(x) order by x.id) from public.%I x where coalesce(to_jsonb(x)->>%L, %L) <> %L',
      t, case t when 'profiles' then 'id' else 'user_id' end, 'seed', 'aaaaaaaa-0000-0000-0000-000000000000') into part;
    result := result || jsonb_build_object(t, part);
  end loop;
  return result;
end $$;
create table test.before as select test.snapshot() as s;

set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000000';

-- every table: A sees own rows only, cannot touch B's, cannot create or give away rows
do $$
declare
  tn text; t text; owner text; n bigint; seeds bigint;
  a constant text := 'aaaaaaaa-0000-0000-0000-000000000000';
  b constant text := 'bbbbbbbb-0000-0000-0000-000000000000';
begin
  foreach t in array array['profiles','targets','foods','food_aliases','log_entries','log_items','edit_events','weight_logs','parse_misses'] loop
    tn := t;
    owner := case t when 'profiles' then 'id' else 'user_id' end;
    seeds := coalesce((select s.n from test.seeds s where s.t = tn), 0);
    execute format('select count(*) from public.%I where %I = %L', t, owner, a) into n;
    perform test.ok(n >= 1, t || ': A reads own rows, owner filled by default');
    execute format('select count(*) from public.%I where %I is distinct from %L', t, owner, a) into n;
    perform test.ok(n = seeds, t || ': A sees nothing of others except seeds, saw ' || n);
    perform test.none(format('update public.%I set %I = %I where %I = %L', t, owner, owner, owner, b));
    perform test.none(format('delete from public.%I where %I = %L', t, owner, b));
    -- insert as B: copy one of A's visible rows, re-owned; RLS rejects before any key check
    execute format('select count(*) from public.%I where %I = %L', t, owner, a) into n;
    perform test.fails(format(
      'insert into public.%1$I select (jsonb_populate_record(x, jsonb_build_object(%2$L, %3$L))).* from public.%1$I x where x.%2$I = %4$L limit 1',
      t, owner, b, a), '42501');
    -- give own rows to B
    perform test.fails(format('update public.%I set %I = %L where %I = %L', t, owner, b, owner, a), '42501');
    perform test.fails(format('truncate public.%I cascade', t), '42501');
    if seeds > 0 then
      perform test.none(format('update public.%I set id = id where user_id is null', t));
      perform test.none(format('delete from public.%I where user_id is null', t));
      perform test.fails(format(
        'insert into public.%1$I select (jsonb_populate_record(x, ''{"id": "new-null", "user_id": null}'')).* from public.%1$I x where x.user_id = %2$L limit 1',
        t, a), '42501');
      perform test.fails(format('update public.%I set user_id = null where user_id = %L', t, a), '42501');
    end if;
  end loop;
end $$;

-- the client's real write path (upsert by id) against B's rows and the seeds
do $$
declare t text; target text;
begin
  foreach t in array array['profiles','targets','foods','food_aliases','log_entries','log_items','edit_events','weight_logs','parse_misses'] loop
    target := case t
      when 'profiles' then 'bbbbbbbb-0000-0000-0000-000000000000'
      when 'foods' then 'b-food'
      when 'food_aliases' then 'b-alias'
      else 'bbbbbbbb-1111-1111-1111-111111111111' end;
    perform test.fails(format(
      'insert into public.%1$I select (jsonb_populate_record(x, jsonb_build_object(''id'', %2$L))).* from public.%1$I x where %3$s limit 1 on conflict (id) do update set id = excluded.id',
      t, target, case t when 'profiles' then 'true' else 'x.user_id = auth.uid()' end), '42501');
  end loop;
end $$;
select test.fails($q$insert into public.foods (id, name, kcal, protein, carbs, fat, default_g, source)
  values ('test-seed-food', 'hijack', 1, 1, 1, 1, 1, 'user') on conflict (id) do update set name = excluded.name$q$, '42501');
select test.fails($q$insert into public.food_aliases (id, food_id, alias)
  values ('test-seed-alias', 'test-seed-food', 'hijack') on conflict (id) do update set alias = excluded.alias$q$, '42501');

-- A's own rows cannot hang off B's entry or B's private food
select test.fails($q$insert into public.log_items (id, entry_id, name, qty, unit, grams, kcal, protein, carbs, fat, source, guessed, position)
  values (gen_random_uuid(), 'bbbbbbbb-1111-1111-1111-111111111111', 'x', 1, '', 1, 1, 1, 1, 1, 'manual', false, 0)$q$, '23503');
select test.fails($q$insert into public.edit_events (id, entry_id, before, after, created_at)
  values (gen_random_uuid(), 'bbbbbbbb-1111-1111-1111-111111111111', '[]', '[]', now())$q$, '23503');
select test.fails($q$update public.log_items set entry_id = 'bbbbbbbb-1111-1111-1111-111111111111'$q$, '23503');
select test.fails($q$insert into public.food_aliases (id, food_id, alias) values ('a-steal', 'b-food', 'x')$q$, '42501');

-- seeds are readable; PostgREST serialises through to_json, so numbers must be JSON numbers
select test.ok(count(*) = 1, 'seed food readable') from public.foods where id = 'test-seed-food';
select test.ok(jsonb_typeof(to_jsonb(f) -> 'kcal') = 'number' and jsonb_typeof(to_jsonb(f) -> 'default_g') = 'number', 'food numbers')
  from public.foods f where id = 'test-seed-food';
select test.ok(bool_and(jsonb_typeof(to_jsonb(i) -> k) = 'number'), 'item numbers')
  from public.log_items i, unnest(array['qty','grams','kcal','protein','carbs','fat','position']) k;
select test.ok(jsonb_typeof(to_jsonb(p) -> 'age') = 'number' and jsonb_typeof(to_jsonb(p) -> 'high_days' -> 0) = 'number', 'profile numbers')
  from public.profiles p;

-- own upsert, and deleting an entry cascades to its items and events
insert into public.weight_logs (id, local_date, kg) values ('aaaaaaaa-1111-1111-1111-111111111111', '2026-11-30', 69)
  on conflict (id) do update set kg = excluded.kg;
-- a second device saves the same date under its own id: the row is updated, B's same date is not
insert into public.weight_logs (id, local_date, kg) values ('aaaaaaaa-2222-2222-2222-222222222222', '2026-11-30', 68)
  on conflict (user_id, local_date) do update set id = excluded.id, kg = excluded.kg;
insert into public.targets (id, effective_from, pattern, high_days, steady, high, low)
  values ('aaaaaaaa-2222-2222-2222-222222222222', '2026-11-30', 'steady', '{}', '{}', '{}', '{}')
  on conflict (user_id, effective_from) do update set id = excluded.id, pattern = excluded.pattern;
select test.ok(count(*) = 1 and max(kg) = 68, 'same-date weight upsert') from public.weight_logs;
select test.ok(count(*) = 1 and max(pattern) = 'steady', 'same-date target upsert') from public.targets;
delete from public.log_entries where id = 'aaaaaaaa-1111-1111-1111-111111111111';
select test.ok((select count(*) from public.log_items) = 0 and (select count(*) from public.edit_events) = 0, 'cascade');

set role anon;
set request.jwt.claim.sub = '';
do $$
declare t text;
begin
  foreach t in array array['profiles','targets','foods','food_aliases','log_entries','log_items','edit_events','weight_logs','parse_misses'] loop
    perform test.fails(format('select 1 from public.%I', t), '42501');
    perform test.fails(format('insert into public.%I default values', t), '42501');
    perform test.fails(format('update public.%I set id = id', t), '42501');
    perform test.fails(format('delete from public.%I', t), '42501');
  end loop;
end $$;

reset role;
select test.ok(test.snapshot() = s, 'B rows and seed rows unchanged') from test.before;
select test.ok((select count(*) from jsonb_each(s) where value <> 'null') = 9, 'snapshot covers all tables') from test.before;
select 'RLS tests passed' as result;
