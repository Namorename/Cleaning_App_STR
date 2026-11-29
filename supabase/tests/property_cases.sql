-- The cases of «Качество объектов» (20261128130000, docs/property-cases.md).
-- Run: npm run test:rls. Runs inside a transaction and rolls back.
--
-- Every transition and condition: opening by the rules, the replay of a load, fixed with and without
-- proof, the watch by days and stays, doubling, few stays, the return within 90 days of «Решён» and a
-- new case after it, the same thing against another of its kind, the office's decisions and rights,
-- idempotency, the triggers, the dormant company and the start. Every value is synthetic: hosts
-- ca000000-…, places 900128xxx.
begin;

alter default privileges for role postgres grant execute on functions to authenticated;

insert into public.hosts (id, name) values
  ('ca000000-0000-4000-8000-00000000000a', 'Cases A'),
  ('ca000000-0000-4000-8000-00000000000b', 'Cases B');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        created_at, updated_at, raw_user_meta_data, raw_app_meta_data)
values
  ('ca000001-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'boss.cases@test.local', 'x', now(), now(), '{"full_name":"Boss"}', '{"role":"manager"}'),
  ('ca000002-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'anna.cases@test.local', 'x', now(), now(), '{"full_name":"Anna"}', '{"role":"cleaner"}'),
  ('ca000003-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'tom.cases@test.local', 'x', now(), now(), '{"full_name":"Tom"}', '{"role":"tech"}'),
  ('ca000009-0000-4000-8000-000000000009', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'oleg.cases@test.local', 'x', now(), now(), '{"full_name":"Oleg"}', '{"role":"manager"}');

update public.profiles set host_id = 'ca000000-0000-4000-8000-00000000000a'
where id in ('ca000001-0000-4000-8000-000000000001', 'ca000002-0000-4000-8000-000000000002',
             'ca000003-0000-4000-8000-000000000003');
update public.profiles set host_id = 'ca000000-0000-4000-8000-00000000000b'
where id = 'ca000009-0000-4000-8000-000000000009';

create or replace function pg_temp.check(label text, got anyelement, want anyelement)
returns void language plpgsql as $fn$
begin
  if got is distinct from want then
    raise exception 'FAIL % — got %, want %', label, got, want;
  end if;
  raise notice 'ok  %', label;
end $fn$;

create or replace function pg_temp.refusal(stmt text) returns text
language plpgsql as $fn$
declare
  v_hint text;
begin
  execute stmt;
  return 'no error';
exception when others then
  get stacked diagnostics v_hint = pg_exception_hint;
  return case when v_hint like 'serverErrors.%' then v_hint else sqlstate end;
end $fn$;

create or replace function pg_temp.as_user(sub text) returns void language sql as $fn$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', '{"sub":"' || sub || '","role":"authenticated"}', true)
$fn$;
create or replace function pg_temp.office() returns void language sql as $fn$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '{}', true)
$fn$;
create or replace function pg_temp.boss() returns void language sql as $fn$
  select pg_temp.as_user('ca000001-0000-4000-8000-000000000001')
$fn$;

create or replace function pg_temp.a() returns uuid language sql immutable as $fn$
  select 'ca000000-0000-4000-8000-00000000000a'::uuid $fn$;
create or replace function pg_temp.t(p_days numeric) returns timestamptz language sql stable as $fn$
  select now() + make_interval(secs => p_days * 86400) $fn$;
create or replace function pg_temp.d(p_days integer) returns date language sql stable as $fn$
  select current_date + p_days $fn$;
create or replace function pg_temp.u(p_n integer) returns uuid language sql immutable as $fn$
  select ('ca2' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid $fn$;

/** A staff task of host A, with what a test does not care about filled in. */
create or replace function pg_temp.task(p_n integer, p_place bigint, p_created numeric, p_status text,
                                        p_resolved numeric default null, p_category uuid default null,
                                        p_closed_how text default null, p_priority text default 'normal',
                                        p_critical boolean default false, p_due date default null)
returns uuid language sql as $fn$
  insert into public.problems (id, host_id, reported_by, title, property_id, priority, critical, status,
                               created_at, resolved_at, closed_how, category_id, due_on)
  values (pg_temp.u(p_n), pg_temp.a(), 'ca000002-0000-4000-8000-000000000002', 'Task ' || p_n, p_place,
          p_priority::public.problem_priority, p_critical, p_status::public.problem_status,
          pg_temp.t(p_created), case when p_resolved is not null then pg_temp.t(p_resolved) end,
          p_closed_how, p_category, p_due)
  returning id
$fn$;

/** A done repair of a task, with a number of photos of the work. */
create or replace function pg_temp.fix(p_n integer, p_place bigint, p_done numeric, p_photos integer)
returns void language plpgsql as $fn$
declare
  v_task uuid := ('ca3' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid;
  v_step uuid := ('ca4' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid;
begin
  insert into public.tasks (id, host_id, property_id, type, status, scheduled_date, assignee_id,
                            started_at, completed_at, completed_by, problem_id)
  values (v_task, pg_temp.a(), p_place, 'maintenance', 'done', (pg_temp.t(p_done))::date,
          'ca000003-0000-4000-8000-000000000003', pg_temp.t(p_done) - interval '1 hour', pg_temp.t(p_done),
          'ca000003-0000-4000-8000-000000000003', pg_temp.u(p_n));
  insert into public.task_steps (id, host_id, task_id, type, sort_order, required)
  values (v_step, pg_temp.a(), v_task, 'photos_after', 1, false);
  insert into public.task_media (host_id, task_id, step_id, kind, storage_path, mime_type, byte_size, uploaded_at)
  select pg_temp.a(), v_task, v_step, 'photo', 'cases/' || p_n || '/' || g || '.jpg', 'image/jpeg', 100, now()
  from generate_series(1, p_photos) g;
end $fn$;

create or replace function pg_temp.assigned(p_n integer, p_at numeric) returns void language sql as $fn$
  insert into public.problem_events (host_id, problem_id, kind, created_at, actor_id)
  values (pg_temp.a(), pg_temp.u(p_n), 'assigned', pg_temp.t(p_at), 'ca000001-0000-4000-8000-000000000001')
$fn$;

create or replace function pg_temp.stay(p_id bigint, p_place bigint, p_arrival integer, p_departure integer)
returns void language sql as $fn$
  insert into public.reservations (id, host_id, property_id, arrival_date, departure_date, status)
  values (p_id, pg_temp.a(), p_place, pg_temp.d(p_arrival), pg_temp.d(p_departure), 'new')
$fn$;

/** A labelled review of a place's theme, its stay exact. */
create or replace function pg_temp.review(p_n integer, p_place bigint, p_theme text, p_day integer,
                                          p_channel text, p_ratings jsonb, p_severity text default 'normal')
returns void language plpgsql as $fn$
declare
  v_id uuid := ('ca5' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid;
begin
  insert into public.guest_signals (id, host_id, provider, kind, external_key, external_listing_id, property_id,
                                    channel, rating, category_ratings, arrival_date, departure_date, submitted_at,
                                    stay_exact, is_hidden)
  values (v_id, pg_temp.a(), 'hostaway', 'review', encode(sha256(('cases' || p_n)::bytea), 'hex'),
          p_place::text, p_place, p_channel::public.signal_channel, 8, p_ratings, pg_temp.d(p_day - 3),
          pg_temp.d(p_day - 1), pg_temp.t(p_day), true, false);
  insert into public.issue_facts (host_id, property_id, theme, layer, severity, month, week, signal_id, origin,
                                  history_slice, detector)
  values (pg_temp.a(), p_place, p_theme, 'guest_review', p_severity::public.problem_priority,
          date_trunc('month', pg_temp.d(p_day))::date, date_trunc('week', pg_temp.d(p_day))::date, v_id,
          'history', date_trunc('week', pg_temp.d(p_day))::date, 'test-1');
end $fn$;

create or replace function pg_temp.case_of(p_place bigint, p_key text) returns public.property_cases
language sql stable as $fn$
  select c.* from public.property_cases c
  where c.family_id = p_place and coalesce(c.theme, c.category_id::text) = p_key
  order by c.is_current desc, c.opened_at desc limit 1
$fn$;

create or replace function pg_temp.events(p_case uuid, p_kind text) returns integer language sql stable as $fn$
  select count(*)::integer from public.property_case_events e where e.case_id = p_case and e.kind::text = p_kind
$fn$;

-- ---------------------------------------------------------------------------------- fixtures
set local session_replication_role = replica;

insert into public.properties (id, host_id, name, city, timezone, parent_id) values
  (900128001, pg_temp.a(), 'Flat 1', 'Praha', 'Europe/Prague', null),
  (900128002, pg_temp.a(), 'Flat 2', 'Praha', 'Europe/Prague', null),
  (900128003, pg_temp.a(), 'Flat 3', 'Praha', 'Europe/Prague', null),
  (900128004, pg_temp.a(), 'Flat 4', 'Praha', 'Europe/Prague', null),
  (900128005, pg_temp.a(), 'Flat 5', 'Praha', 'Europe/Prague', null),
  (900128006, pg_temp.a(), 'Flat 6', 'Praha', 'Europe/Prague', null),
  (900128007, pg_temp.a(), 'Flat 7', 'Praha', 'Europe/Prague', null),
  (900128008, pg_temp.a(), 'Flat 8', 'Praha', 'Europe/Prague', null),
  (900128010, pg_temp.a(), 'House 10', 'Praha', 'Europe/Prague', null),
  (900128011, pg_temp.a(), 'House 10 room 1', 'Praha', 'Europe/Prague', 900128010),
  (900128012, pg_temp.a(), 'House 10 room 2', 'Praha', 'Europe/Prague', 900128010),
  (900128013, pg_temp.a(), 'House 13', 'Praha', 'Europe/Prague', null),
  (900128014, pg_temp.a(), 'House 13 room 1', 'Praha', 'Europe/Prague', 900128013),
  (900128015, pg_temp.a(), 'Flat 15', 'Praha', 'Europe/Prague', null),
  (900128016, pg_temp.a(), 'Flat 16', 'Praha', 'Europe/Prague', null),
  (900128017, pg_temp.a(), 'Flat 17', 'Praha', 'Europe/Prague', null),
  (900128018, pg_temp.a(), 'Flat 18', 'Praha', 'Europe/Prague', null),
  (900128099, 'ca000000-0000-4000-8000-00000000000b', 'Their flat', 'Praha', 'Europe/Prague', null);

insert into public.problem_categories (id, host_id, name, priority, critical, sort_order, theme, not_quality) values
  ('ca100001-0000-4000-8000-000000000000', pg_temp.a(), 'Hot water', 'high', true, 1, 'hot_water', false),
  ('ca100002-0000-4000-8000-000000000000', pg_temp.a(), 'Plumbing', 'normal', false, 2, 'plumbing', false),
  ('ca100003-0000-4000-8000-000000000000', pg_temp.a(), 'Taps', 'normal', false, 3, 'plumbing', false),
  ('ca100004-0000-4000-8000-000000000000', pg_temp.a(), 'Cosmetic', 'low', false, 4, null, false),
  ('ca100005-0000-4000-8000-000000000000', pg_temp.a(), 'Delivery', 'low', false, 5, null, true);

-- S1: critical hot water — fixed with photos, two stays, resolved; back again, fixed without photos.
select pg_temp.task(1, 900128001, -30, 'resolved', -29, 'ca100001-0000-4000-8000-000000000000', 'worker', 'high', true);
select pg_temp.assigned(1, -29.95);
select pg_temp.fix(1, 900128001, -29, 2);
select pg_temp.stay(900128901, 900128001, -27, -25);
select pg_temp.stay(900128902, 900128001, -22, -20);
select pg_temp.task(2, 900128001, -10, 'resolved', -9, 'ca100001-0000-4000-8000-000000000000', 'worker', 'high', true);
select pg_temp.assigned(2, -9.95);
select pg_temp.fix(2, 900128001, -9, 0);

-- S2: heating (seasonal), closed by the office with nobody else: doubled, at least 21 days.
insert into public.problem_themes (problem_id, theme, source, detector)
select pg_temp.task(3, 900128002, -40, 'resolved', -39, null, 'manager_self'), 'heating', 'dict', 'dict-v1';

-- S3: a kettle fixed 49 days ago, one stay of three: the watch waits longer.
insert into public.problem_themes (problem_id, theme, source, detector)
select pg_temp.task(4, 900128003, -50, 'resolved', -49, null, 'worker'), 'kettle', 'dict', 'dict-v1';
select pg_temp.fix(4, 900128003, -49, 1);
select pg_temp.stay(900128903, 900128003, -45, -43);

-- S4: a kettle fixed 79 days ago, no stays: «Решён · мало данных» at 60 days; then back within 90.
insert into public.problem_themes (problem_id, theme, source, detector)
select pg_temp.task(5, 900128004, -80, 'resolved', -79, null, 'worker'), 'kettle', 'dict', 'dict-v1';
select pg_temp.fix(5, 900128004, -79, 1);
insert into public.problem_themes (problem_id, theme, source, detector)
select pg_temp.task(6, 900128004, -5, 'open'), 'kettle', 'dict', 'dict-v1';

-- S5: a kettle to be made «Решён» 100 days ago by hand, then a new task (live).
insert into public.problem_themes (problem_id, theme, source, detector)
select pg_temp.task(7, 900128005, -30, 'resolved', -29, null, 'worker'), 'kettle', 'dict', 'dict-v1';
select pg_temp.fix(7, 900128005, -29, 1);

-- S6: reviews.
select pg_temp.review(1, 900128006, 'smell', -20, 'airbnb', '{"cleanliness": 8}');
select pg_temp.review(3, 900128007, 'hot_water', -12, 'booking', '{"facilities": 5}', 'high');
select pg_temp.review(4, 900128007, 'furniture', -12, 'booking', '{"comfort": 2.5}', 'high');
select pg_temp.review(5, 900128007, 'location', -12, 'airbnb', '{"location": 4}');
select pg_temp.review(6, 900128007, 'location', -8, 'airbnb', '{"location": 4}');

-- S7: a category bound to no theme (with a dictionary theme the night wrote), and «Доставка».
select pg_temp.task(9, 900128008, -3, 'open', null, 'ca100004-0000-4000-8000-000000000000');
insert into public.problem_themes (problem_id, theme, source, detector)
values (pg_temp.u(9), 'furniture', 'dict', 'dict-v1');
select pg_temp.task(10, 900128008, -3, 'open', null, 'ca100005-0000-4000-8000-000000000000');

-- S8: plumbing, a broad theme: another room and category is another case; the same room returns.
select pg_temp.task(11, 900128011, -30, 'resolved', -29, 'ca100002-0000-4000-8000-000000000000', 'worker');
select pg_temp.fix(11, 900128011, -29, 1);
select pg_temp.task(12, 900128012, -20, 'open', null, 'ca100003-0000-4000-8000-000000000000');
select pg_temp.task(13, 900128014, -30, 'resolved', -29, 'ca100002-0000-4000-8000-000000000000', 'worker');
select pg_temp.fix(13, 900128014, -29, 1);
select pg_temp.task(14, 900128014, -10, 'open', null, 'ca100002-0000-4000-8000-000000000000');

-- S11: a high task nobody took for two days; an assigned one past its due day.
select pg_temp.task(15, 900128015, -2, 'open', null, 'ca100002-0000-4000-8000-000000000000', null, 'high');
select pg_temp.task(16, 900128016, -1, 'assigned', null, 'ca100002-0000-4000-8000-000000000000', null, 'normal',
                    false, pg_temp.d(-1));

set local session_replication_role = origin;

-- ---------------------------------------------------------------------------------- the rules
select pg_temp.check('rules: tech critical watch 7 days and 2 stays',
  (select row(w.days, w.stays)::text from public.property_case_watch_plan('tech', true, false, false, false) w),
  '(7,2)');
select pg_temp.check('rules: no proof doubles the days',
  (select row(w.days, w.stays)::text from public.property_case_watch_plan('cleanliness', false, false, true, false) w),
  '(42,3)');
select pg_temp.check('rules: a return doubles the days and asks one stay more',
  (select row(w.days, w.stays)::text from public.property_case_watch_plan('checkin', false, false, false, true) w),
  '(28,4)');
select pg_temp.check('rules: a seasonal theme is watched at least 21 days',
  (select row(w.days, w.stays)::text from public.property_case_watch_plan('tech', false, true, false, false) w),
  '(21,3)');
select pg_temp.check('rules: no watch is longer than 60 days',
  (select w.days from public.property_case_watch_plan('comfort', false, false, true, true) w), 60);
select pg_temp.check('rules: a normal case may wait 24 hours, its work 96',
  (select row((r -> 'stuck_new_hours' ->> 'normal'), (r -> 'stuck_work_hours' ->> 'normal'))::text
   from public.property_case_rules() r), '(24,96)');

-- ---------------------------------------------------------------------------------- dormant
insert into public.problems (id, host_id, reported_by, title, property_id, status, category_id)
values (pg_temp.u(90), pg_temp.a(), 'ca000002-0000-4000-8000-000000000002', 'Before the start', 900128017,
        'open', 'ca100002-0000-4000-8000-000000000000');
select pg_temp.check('dormant: a new task opens no case before the start day',
  (select count(*)::integer from public.property_cases c where c.family_id = 900128017), 0);
select pg_temp.check('dormant: the night does nothing',
  public.property_cases_sweep(pg_temp.a(), false), '{"dormant": true}'::jsonb);

-- ---------------------------------------------------------------------------------- S1 replay
select public.property_case_take(pg_temp.a(), 900128001, 'hot_water', null, true);
select pg_temp.check('S1: a staff task opens its case at once', (pg_temp.case_of(900128001, 'hot_water')).opened_by_rule, 'task');
select pg_temp.check('S1: resolved once after the watch of 7 days and 2 stays',
  pg_temp.events((pg_temp.case_of(900128001, 'hot_water')).id, 'resolved'), 1);
select pg_temp.check('S1: the second task within 90 days of «Решён» is a return',
  (pg_temp.case_of(900128001, 'hot_water')).returns, 1);
select pg_temp.check('S1: fixed twice', pg_temp.events((pg_temp.case_of(900128001, 'hot_water')).id, 'fixed'), 2);
select pg_temp.check('S1: the second fix had no photo', (pg_temp.case_of(900128001, 'hot_water')).fix_evidence, 'no_photo');
select pg_temp.check('S1: no proof and a return: 7 × 2 × 2 = 28 days, 2 + 1 stays',
  row((pg_temp.case_of(900128001, 'hot_water')).watch_days,
      (pg_temp.case_of(900128001, 'hot_water')).watch_stays_needed)::text, '(28,3)');
select pg_temp.check('S1: on watch now', (pg_temp.case_of(900128001, 'hot_water')).state::text, 'watching');
select pg_temp.check('S1: every event of the load is marked as loaded',
  (select bool_and(e.backfill) from public.property_case_events e
   where e.case_id = (pg_temp.case_of(900128001, 'hot_water')).id), true);

-- ---------------------------------------------------------------------------------- S2–S4
select public.property_case_take(pg_temp.a(), 900128002, 'heating', null, true);
select pg_temp.check('S2: the office closed it alone: no proof', (pg_temp.case_of(900128002, 'heating')).fix_evidence, 'office_only');
select pg_temp.check('S2: heating is seasonal (21) and unproven (× 2)', (pg_temp.case_of(900128002, 'heating')).watch_days, 42);

select public.property_case_take(pg_temp.a(), 900128003, 'kettle', null, true);
select pg_temp.check('S3: days passed, one stay of three: still on watch, extended',
  row((pg_temp.case_of(900128003, 'kettle')).state, (pg_temp.case_of(900128003, 'kettle')).watch_extended,
      (pg_temp.case_of(900128003, 'kettle')).watch_stays_seen)::text, '(watching,t,1)');
select pg_temp.check('S3: a long watch is flagged',
  public.property_case_stuck((pg_temp.case_of(900128003, 'kettle')).id) ->> 'reason', 'long_watch');

select public.property_case_take(pg_temp.a(), 900128004, 'kettle', null, true);
select pg_temp.check('S4: no stays in 60 days: resolved with few data',
  (select e.params ->> 'note' from public.property_case_events e
   where e.case_id = (pg_temp.case_of(900128004, 'kettle')).id and e.kind = 'resolved'), 'few_stays');
select pg_temp.check('S4: a task 14 days after «Решён» brings it back',
  row((pg_temp.case_of(900128004, 'kettle')).state, (pg_temp.case_of(900128004, 'kettle')).returns)::text,
  '(returned,1)');

-- ---------------------------------------------------------------------------------- S6 reviews
select pg_temp.check('S6: one ordinary review opens no case',
  public.property_case_take(pg_temp.a(), 900128006, 'smell', null, true), null::uuid);
select pg_temp.review(2, 900128006, 'smell', -10, 'airbnb', '{"cleanliness": 8}');
select public.property_case_take(pg_temp.a(), 900128006, 'smell', null, true);
select pg_temp.check('S6: the second within 90 days opens it, with both',
  row((pg_temp.case_of(900128006, 'smell')).opened_by_rule,
      (select count(*) from public.property_case_links l where l.case_id = (pg_temp.case_of(900128006, 'smell')).id))::text,
  '(repeat,2)');
select public.property_case_take(pg_temp.a(), 900128007, 'hot_water', null, true);
select pg_temp.check('S6: an urgent review «плохо» in its area, of a breakable theme, opens at once',
  (pg_temp.case_of(900128007, 'hot_water')).opened_by_rule, 'review');
select pg_temp.check('S6: urgent and «плохо» about furniture waits for a second signal',
  public.property_case_take(pg_temp.a(), 900128007, 'furniture', null, true), null::uuid);
select pg_temp.check('S6: the location is outside our reach: never a case',
  public.property_case_take(pg_temp.a(), 900128007, 'location', null, true), null::uuid);

-- ---------------------------------------------------------------------------------- S7 keys
select pg_temp.check('S7: a category with no theme keys the case, not the dictionary',
  (select row(k.theme, k.category_id)::text from public.property_case_problem_key(pg_temp.u(9)) k),
  row(null::text, 'ca100004-0000-4000-8000-000000000000'::uuid)::text);
select pg_temp.check('S7: «Доставка» is no case', (select count(*)::integer from public.property_case_problem_key(pg_temp.u(10))), 0);
select public.property_case_take(pg_temp.a(), 900128008, null, 'ca100004-0000-4000-8000-000000000000', true);
select pg_temp.check('S7: the category case is of comfort',
  (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).area::text, 'comfort');

-- ---------------------------------------------------------------------------------- S8 broad
select public.property_case_take(pg_temp.a(), 900128010, 'plumbing', null, true);
select pg_temp.check('S8: another room and category of plumbing is another case',
  (select count(*)::integer from public.property_cases c where c.family_id = 900128010 and c.theme = 'plumbing'), 2);
select pg_temp.check('S8: the watched one goes on, the new one is current',
  (select string_agg(c.state || ':' || c.is_current, ',' order by c.opened_at) from public.property_cases c
   where c.family_id = 900128010 and c.theme = 'plumbing'), 'watching:false,new:true');
select public.property_case_take(pg_temp.a(), 900128013, 'plumbing', null, true);
select pg_temp.check('S8: the same room again is a return', (pg_temp.case_of(900128013, 'plumbing')).returns, 1);

-- ---------------------------------------------------------------------------------- S11 stuck
update public.hosts set property_cases_since = pg_temp.d(-100) where id = pg_temp.a();
select public.property_case_take(pg_temp.a(), 900128015, 'plumbing', null, true);
-- As if the load had run 100 days ago: a loaded case waits from the moment it was loaded.
update public.property_case_events e set recorded_at = pg_temp.d(-100)
where e.case_id = (pg_temp.case_of(900128015, 'plumbing')).id;
select pg_temp.check('S11: a high case nobody took for 2 days waits too long',
  public.property_case_stuck((pg_temp.case_of(900128015, 'plumbing')).id) ->> 'reason', 'no_action');
select public.property_case_take(pg_temp.a(), 900128016, 'plumbing', null, true);
select pg_temp.check('S11: work past its due day waits too long',
  public.property_case_stuck((pg_temp.case_of(900128016, 'plumbing')).id) ->> 'reason', 'overdue');
-- Loaded just now: the smell case, opened 10 days ago, waits from the moment of the load (< 24 h),
-- not from its first signal nor from the midnight of the start day.
select pg_temp.check('S11: a case the load found waits from the moment of the load at the earliest',
  (select public.property_case_stuck(c.id) is null from public.property_cases c where c.family_id = 900128006), true);
update public.property_case_events e set recorded_at = now() - interval '30 hours'
where e.case_id in (select c.id from public.property_cases c where c.family_id = 900128006);
select pg_temp.check('S11: a loaded case 30 hours after its load waits too long',
  (select public.property_case_stuck(c.id) ->> 'reason' from public.property_cases c
   where c.family_id = 900128006),
  'no_action');

-- ---------------------------------------------------------------------------------- S5 live, 90 days
select public.property_case_take(pg_temp.a(), 900128005, 'kettle', null, true);
update public.property_cases
set state = 'resolved', resolved_at = now() - interval '100 days', resolved_note = 'ok'
where family_id = 900128005;
insert into public.problems (id, host_id, reported_by, title, property_id, status)
values (pg_temp.u(8), pg_temp.a(), 'ca000002-0000-4000-8000-000000000002', 'Kettle again', 900128005, 'open');
insert into public.problem_themes (problem_id, theme, source, detector) values (pg_temp.u(8), 'kettle', 'dict', 'dict-v1');
select pg_temp.check('S5: a signal 100 days after «Решён» opens a new case; the old one is history',
  (select string_agg(c.state || ':' || c.is_current, ',' order by c.opened_at) from public.property_cases c
   where c.family_id = 900128005), 'resolved:false,new:true');

-- ---------------------------------------------------------------------------------- S13 live
insert into public.problems (id, host_id, reported_by, title, property_id, priority, critical, status, category_id)
values (pg_temp.u(17), pg_temp.a(), 'ca000002-0000-4000-8000-000000000002', 'No hot water', 900128018, 'high', true,
        'open', 'ca100001-0000-4000-8000-000000000000');
select pg_temp.check('S13: a new task opens its case at once', (pg_temp.case_of(900128018, 'hot_water')).state::text, 'new');
select pg_temp.check('S13: critical from its category', (pg_temp.case_of(900128018, 'hot_water')).critical, true);
update public.problems set status = 'assigned' where id = pg_temp.u(17);
select pg_temp.check('S13: somebody on it: in work', (pg_temp.case_of(900128018, 'hot_water')).state::text, 'in_work');

-- ---------------------------------------------------------------------------------- S9 office
select pg_temp.as_user('ca000002-0000-4000-8000-000000000002');
select pg_temp.check('S9: a cleaner cannot decide on a case',
  pg_temp.refusal(format($q$select public.decide_property_case(%L, 'accept', 'outside_control')$q$,
                         (select c.id from public.property_cases c where c.family_id = 900128006))),
  'serverErrors.managerOnly');
select pg_temp.check('S9: nor read the cases', (select count(*)::integer from public.property_cases), 0);
select pg_temp.as_user('ca000009-0000-4000-8000-000000000009');
select pg_temp.check('S9: a manager of another company finds no such case',
  pg_temp.refusal(format($q$select public.decide_property_case(%L, 'accept', 'outside_control')$q$,
                         (select c.id from public.property_cases c where c.family_id = 900128006))),
  'serverErrors.caseNotFound');
select pg_temp.check('S9: nor reads them', (select count(*)::integer from public.property_cases), 0);

select pg_temp.office();
create temp table s9 as select c.id from public.property_cases c where c.family_id = 900128006;
grant select on s9 to authenticated;
select pg_temp.boss();
select pg_temp.check('S9: the office reads the company''s cases',
  (select count(*) > 0 from public.property_cases), true);
select pg_temp.check('S9: accepting needs a reason of acceptance',
  pg_temp.refusal(format($q$select public.decide_property_case(%L, 'accept', 'false_signal')$q$, (select id from s9))),
  'serverErrors.caseReasonNeeded');
select public.decide_property_case((select id from s9), 'accept', 'outside_control');
select pg_temp.check('S9: accepted, by whom, with a review day in 90 days',
  (select row(c.state, c.decided_by, c.review_on)::text from public.property_cases c where c.id = (select id from s9)),
  row('accepted', 'ca000001-0000-4000-8000-000000000001'::uuid, current_date + 90)::text);
select public.decide_property_case((select id from s9), 'reopen');
select pg_temp.check('S9: back into work: new again',
  (select c.state::text from public.property_cases c where c.id = (select id from s9)), 'new');
select public.decide_property_case((select id from s9), 'dismiss', 'false_signal');
select pg_temp.check('S9: dismissed is no longer the current case',
  (select row(c.state, c.is_current)::text from public.property_cases c where c.id = (select id from s9)),
  '(dismissed,f)');
select public.decide_property_case((select id from s9), 'reopen');
select pg_temp.check('S9: a dismissed case brought back is current again',
  (select row(c.state, c.is_current)::text from public.property_cases c where c.id = (select id from s9)), '(new,t)');
select pg_temp.office();
create temp table s9_before as select count(*) as n from public.property_case_events e where e.case_id = (select id from s9);
grant select on s9_before to authenticated;
select pg_temp.boss();
select public.decide_property_case((select id from s9), 'note', null, null, null, 'Look at the photos');
select pg_temp.office();
select pg_temp.check('S9: the office''s comment is kept on the case, never in its journal',
  row((select c.office_note from public.property_cases c where c.id = (select id from s9)),
      (select count(*) from public.property_case_events e where e.case_id = (select id from s9)) - (select n from s9_before))::text,
  '("Look at the photos",0)');

select pg_temp.boss();
select public.decide_property_case((pg_temp.case_of(900128002, 'heating')).id, 'extend', null, null, 5);
select pg_temp.office();
select pg_temp.check('S9: a watch extended by hand by 5 days',
  (pg_temp.case_of(900128002, 'heating')).watch_days, 47);
select pg_temp.boss();
select public.decide_property_case((pg_temp.case_of(900128003, 'kettle')).id, 'resolve');
select pg_temp.office();
select pg_temp.check('S9: set resolved where the rules erred, in the journal',
  row((pg_temp.case_of(900128003, 'kettle')).state, (pg_temp.case_of(900128003, 'kettle')).resolved_note,
      pg_temp.events((pg_temp.case_of(900128003, 'kettle')).id, 'state_set'))::text, '(resolved,manual,1)');
select pg_temp.boss();
select public.decide_property_case((pg_temp.case_of(900128003, 'kettle')).id, 'accept', 'property_feature');
select pg_temp.office();
select pg_temp.check('S9: a resolved case can be accepted: it is no longer «Решён»',
  row((pg_temp.case_of(900128003, 'kettle')).state,
      (pg_temp.case_of(900128003, 'kettle')).resolved_at is null)::text, '(accepted,t)');
select pg_temp.check('S9: an accepted case waits quietly until its review day',
  public.property_case_stuck((pg_temp.case_of(900128003, 'kettle')).id) is null, true);
update public.property_cases set review_on = current_date - 1
where id = (pg_temp.case_of(900128003, 'kettle')).id;
select pg_temp.check('S9: on its review day it asks for an eye again',
  public.property_case_stuck((pg_temp.case_of(900128003, 'kettle')).id) ->> 'reason', 'review_due');

-- A case resolved by hand that was never fixed: a task after it brings it back, as a fixed one would.
select pg_temp.boss();
select public.decide_property_case((pg_temp.case_of(900128015, 'plumbing')).id, 'resolve');
select pg_temp.office();
select pg_temp.task(40, 900128015, 0.01, 'open', null, 'ca100002-0000-4000-8000-000000000000', null, 'high');
select pg_temp.check('S9: a task after a resolve by hand with no fix brings the case back',
  row((pg_temp.case_of(900128015, 'plumbing')).state, (pg_temp.case_of(900128015, 'plumbing')).returns)::text,
  '(returned,1)');

-- Links by hand are stronger than the night.
select pg_temp.boss();
select public.link_property_case_problem(
  (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).id, pg_temp.u(9), false);
select pg_temp.office();
select public.property_case_take(pg_temp.a(), 900128008, null, 'ca100004-0000-4000-8000-000000000000', false);
select pg_temp.check('S9: a task taken away by hand is not linked again by the night',
  (select row(l.excluded, l.link_source)::text from public.property_case_links l where l.problem_id = pg_temp.u(9)),
  '(t,manual)');
create temp table unlinked_once as
select count(*) as n from public.property_case_events e
where e.case_id = (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).id
  and e.kind = 'work_unlinked';
select pg_temp.boss();
select public.link_property_case_problem(
  (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).id, pg_temp.u(9), false);
select pg_temp.office();
select pg_temp.check('S9: taken away again (a second click): no second line in the journal',
  (select count(*) from public.property_case_events e
   where e.case_id = (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).id
     and e.kind = 'work_unlinked'), (select n from unlinked_once));
select pg_temp.boss();
select public.link_property_case_problem(
  (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).id, pg_temp.u(9), true);
select pg_temp.office();
select pg_temp.check('S9: linked back by hand',
  (select row(l.excluded, l.link_source)::text from public.property_case_links l where l.problem_id = pg_temp.u(9)),
  '(f,manual)');
select pg_temp.boss();
select pg_temp.check('S9: a task of another place cannot be linked',
  pg_temp.refusal(format($q$select public.link_property_case_problem(%L, %L, true)$q$,
                         (pg_temp.case_of(900128008, 'ca100004-0000-4000-8000-000000000000')).id, pg_temp.u(1))),
  'serverErrors.caseTaskOtherPlace');
select pg_temp.office();

-- ---------------------------------------------------------------------------------- idempotency
create temp table before_night as
select coalesce(max(e.id), 0) as last_id from public.property_case_events e;
select public.property_cases_sweep(pg_temp.a(), false);
select pg_temp.check('the night writes lines of loaded cases too, and none of them is marked as loaded',
  (select row(count(*) > 0, coalesce(bool_or(e.backfill), false))::text
   from public.property_case_events e
   join public.property_cases c on c.id = e.case_id and c.backfill
   where e.id > (select last_id from before_night)),
  '(t,f)');
create temp table counts1 as
select (select count(*) from public.property_cases c where c.host_id = pg_temp.a()) as cases,
       (select count(*) from public.property_case_links l where l.host_id = pg_temp.a()) as links,
       (select count(*) from public.property_case_events e where e.host_id = pg_temp.a()) as events;
select public.property_cases_sweep(pg_temp.a(), false);
select pg_temp.check('the night run twice changes nothing the second time',
  (select row(count(*), (select count(*) from public.property_case_links l where l.host_id = pg_temp.a()),
              (select count(*) from public.property_case_events e where e.host_id = pg_temp.a()))::text
   from public.property_cases c where c.host_id = pg_temp.a()),
  (select row(cases, links, events)::text from counts1));

-- One case that fails loses itself for the night, not the night (review 29.11).
create function pg_temp.fail_heating() returns trigger language plpgsql as $fn$
begin
  if new.family_id = 900128002 then
    raise exception 'test: this case fails';
  end if;
  return new;
end $fn$;
create trigger fail_heating before update on public.property_cases
  for each row execute function pg_temp.fail_heating();
select pg_temp.check('a failing case is counted and the night goes on',
  (select (r ->> 'failed')::integer >= 1 and (r ->> 'keys')::integer > 1
   from public.property_cases_sweep(pg_temp.a(), false) r), true);
drop trigger fail_heating on public.property_cases;

-- ---------------------------------------------------------------------------------- the start
select pg_temp.check('the start refuses a company that has started',
  pg_temp.refusal($q$select public.property_cases_start('ca000000-0000-4000-8000-00000000000a')$q$), 'P0001');
select pg_temp.check('the start of a company with nothing: its day set, nothing made',
  (select (r ->> 'backfill')::boolean and (r ->> 'since')::date = (now() at time zone 'Europe/Prague')::date
   from public.property_cases_start('ca000000-0000-4000-8000-00000000000b') r), true);
select pg_temp.check('the start day is the company''s day (Prague), not the UTC one',
  (select h.property_cases_since from public.hosts h where h.id = 'ca000000-0000-4000-8000-00000000000b'),
  (now() at time zone 'Europe/Prague')::date);
select pg_temp.check('the night job runs after the quality refresh, outside 03:00–04:40 UTC',
  (select j.schedule from cron.job j where j.jobname = 'refresh-property-cases'), '55 6 * * *');
select pg_temp.check('the night serves every company that has started, not the default one only',
  (select j.command from cron.job j where j.jobname = 'refresh-property-cases')
    like '%from public.hosts h where h.property_cases_since is not null%', true);
select pg_temp.check('a trigger waits for a locked case 2 s at most, then leaves it to the night',
  (select count(*)::integer from pg_proc p
   where p.proname in ('property_cases_problem_trigger', 'property_cases_problems_trigger',
                       'property_cases_tasks_trigger', 'property_cases_steps_trigger')
     and 'lock_timeout=2s' = any (p.proconfig)), 4);

rollback;
