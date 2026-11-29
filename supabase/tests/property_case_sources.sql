-- The sources, the portfolio's theme with its priority, a task from a case and API v1 of the cases
-- (20261129120000, docs/property-cases.md §10–§13). Run: npm run test:rls. Runs inside a transaction
-- and rolls back.
--
-- What is being protected (owner, 2026-11-29):
--   * a number opens exactly its rows: a theme's sources follow the counting rules (hidden reviews out,
--     chats only while shown, the window's grain); a review keeps its month, a task its day;
--   * the office alone reads them, of its own company; another company's place is none;
--   * the priority is one formula with its weights in one place;
--   * a task made from a case is the case's: its house, category and theme, linked by hand, one line
--     in the journal, a repeat adds nothing;
--   * API v1 reads with quality:read, decides with quality:decide (and makes a task with tasks:create
--     too), sees the houses of a limited key alone, and never answers a guest's words, a title, a
--     name, the id of a review or the cleaning before a stay.
--
-- Every value is synthetic: hosts cb000000-…, places 900129xxx.
begin;

-- The temporary helpers run as the roles a check plays (authenticated); rolled back with the rest.
alter default privileges for role postgres grant execute on functions to authenticated;

insert into public.hosts (id, name) values
  ('cb000000-0000-4000-8000-00000000000a', 'Sources A'),
  ('cb000000-0000-4000-8000-00000000000b', 'Sources B');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        created_at, updated_at, raw_user_meta_data, raw_app_meta_data)
select ('cb00000' || u.n || '-0000-4000-8000-00000000000' || u.n)::uuid,
       '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       lower(u.name) || '.sources1129@test.local', 'x', now(), now(),
       jsonb_build_object('full_name', u.name), jsonb_build_object('role', u.role)
from (values (1, 'Ada', 'admin'), (2, 'Anna', 'cleaner'), (3, 'Tom', 'tech'), (4, 'Bob', 'admin'),
             (5, 'Rita', 'reception')) u(n, name, role);
update public.profiles
set host_id = case when id = 'cb000004-0000-4000-8000-000000000004'
                   then 'cb000000-0000-4000-8000-00000000000b'::uuid
                   else 'cb000000-0000-4000-8000-00000000000a'::uuid end
where id::text like 'cb00000_-0000-4000-8000-00000000000_';

create or replace function pg_temp.check(label text, got anyelement, want anyelement)
returns void language plpgsql as $fn$
begin
  if got is distinct from want then
    raise exception 'FAIL % — got %, want %', label, got, want;
  end if;
  raise notice 'ok  %', label;
end $fn$;

/** The hint of the refusal a statement meets: serverErrors.* or api:*, else its SQLSTATE. */
create or replace function pg_temp.refusal(stmt text) returns text
language plpgsql as $fn$
declare
  v_hint text;
begin
  execute stmt;
  return 'no error';
exception when others then
  get stacked diagnostics v_hint = pg_exception_hint;
  return case when v_hint like 'serverErrors.%' or v_hint like 'api:%' then v_hint else sqlstate end;
end $fn$;

create or replace function pg_temp.as_user(sub uuid) returns void language sql as $fn$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', sub, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', sub::text, true)
$fn$;
create or replace function pg_temp.office() returns void language sql as $fn$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '{}', true),
         set_config('request.jwt.claim.sub', '', true)
$fn$;

create or replace function pg_temp.a() returns uuid language sql immutable as $fn$
  select 'cb000000-0000-4000-8000-00000000000a'::uuid $fn$;
create or replace function pg_temp.ada() returns uuid language sql immutable as $fn$
  select 'cb000001-0000-4000-8000-000000000001'::uuid $fn$;
create or replace function pg_temp.anna() returns uuid language sql immutable as $fn$
  select 'cb000002-0000-4000-8000-000000000002'::uuid $fn$;
create or replace function pg_temp.bob() returns uuid language sql immutable as $fn$
  select 'cb000004-0000-4000-8000-000000000004'::uuid $fn$;
create or replace function pg_temp.rita() returns uuid language sql immutable as $fn$
  select 'cb000005-0000-4000-8000-000000000005'::uuid $fn$;
create or replace function pg_temp.u(p_n integer) returns uuid language sql immutable as $fn$
  select ('cb2' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid $fn$;
create or replace function pg_temp.d(t text) returns text language sql as $fn$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex') $fn$;
create or replace function pg_temp.month_ago(p_months integer) returns date language sql stable as $fn$
  select (date_trunc('month', (now() at time zone 'Europe/Prague')::date::timestamp)
          - make_interval(months => p_months))::date $fn$;

/** A review of a place: its ratings, its words (which nothing here may answer), and a label. */
create or replace function pg_temp.review(p_n integer, p_place bigint, p_theme text, p_months_ago integer,
                                          p_ratings jsonb, p_hidden boolean default false,
                                          p_host uuid default 'cb000000-0000-4000-8000-00000000000a')
returns uuid language plpgsql as $fn$
declare
  v_id uuid := pg_temp.u(500 + p_n);
  v_day date := pg_temp.month_ago(p_months_ago) + 9;
begin
  insert into public.guest_signals (id, host_id, provider, kind, external_key, external_listing_id, property_id,
                                    room_id, channel, rating, category_ratings, arrival_date, departure_date,
                                    submitted_at, stay_exact, is_hidden, public_text, private_text,
                                    text_purge_after)
  values (v_id, p_host, 'hostaway', 'review', encode(sha256(('sources' || p_n)::bytea), 'hex'),
          p_place::text, p_place, case when p_place = 900129001 then 900129002 end, 'booking', 6, p_ratings,
          v_day - 3, v_day, v_day::timestamptz + interval '2 days', false, p_hidden,
          'SECRET-GUEST-WORDS ' || p_n, 'SECRET-PRIVATE-WORDS', current_date + 30);
  insert into public.issue_facts (host_id, property_id, theme, layer, severity, month, week, channel, signal_id,
                                  origin, history_slice, detector)
  values (p_host, p_place, p_theme, 'guest_review', 'high', date_trunc('month', v_day)::date, null, 'booking',
          v_id, 'history', date_trunc('week', v_day)::date, 'test-1');
  return v_id;
end $fn$;

-- ---------------------------------------------------------------------------------- fixtures
set local session_replication_role = replica;

insert into public.properties (id, host_id, name, city, timezone, parent_id) values
  (900129001, pg_temp.a(), 'House 1', 'Praha', 'Europe/Prague', null),
  (900129002, pg_temp.a(), 'House 1 room A', 'Praha', 'Europe/Prague', 900129001),
  (900129003, pg_temp.a(), 'Flat 3', 'Brno', 'Europe/Prague', null),
  (900129009, 'cb000000-0000-4000-8000-00000000000b', 'Their flat', 'Praha', 'Europe/Prague', null);

insert into public.problem_categories (id, host_id, name, priority, critical, sort_order, theme, not_quality) values
  ('cb100001-0000-4000-8000-000000000000', pg_temp.a(), 'Broken chair', 'high', true, 1, 'furniture', false);

-- House 1, furniture: a review last month (with a card about furniture and its task), a hidden review,
-- a cleaner's comment this month, a staff task in the room this month, a chat this week.
select pg_temp.review(1, 900129001, 'furniture', 1, '{"comfort": 4, "cleanliness": 10, "staff": 10}') \gset r1_
select pg_temp.review(2, 900129001, 'furniture', 1, '{"comfort": 2}', true) \gset r2_
insert into public.problems (id, host_id, reported_by, title, description, property_id, priority, critical, status,
                             created_at, category_id, source, source_facts)
values
  (pg_temp.u(1), pg_temp.a(), pg_temp.anna(), 'TASK-TITLE-MARK chair', 'TASK-DESC-MARK', 900129002, 'high', true,
   'open', now() - interval '2 days', 'cb100001-0000-4000-8000-000000000000', 'staff', null),
  (pg_temp.u(2), pg_temp.a(), null, 'From the review', null, 900129001, 'normal', false,
   'resolved', now() - interval '20 days', null, 'review', '{}'::jsonb);
insert into public.problem_themes (problem_id, theme, source, detector) values
  (pg_temp.u(1), 'furniture', 'manual', 'manual'), (pg_temp.u(2), 'furniture', 'signal', 'test-1');
insert into public.signal_findings (id, host_id, signal_id, property_id, kind, subject, urgency, summary,
                                    summary_i18n, detector, status, problem_id)
values (pg_temp.u(3), pg_temp.a(), (select id from public.guest_signals where id = pg_temp.u(501)), 900129001,
        'repair', 'furniture', 'normal', 'SECRET-SUMMARY', '{}', 'test-1', 'task_created', pg_temp.u(2));
insert into public.issue_facts (host_id, property_id, theme, layer, severity, month, week, problem_id, origin, detector)
values (pg_temp.a(), 900129001, 'furniture', 'staff_report', 'high',
        date_trunc('month', now() at time zone 'Europe/Prague')::date,
        date_trunc('week', now() at time zone 'Europe/Prague')::date, pg_temp.u(1), 'stream', 'manual');
insert into public.tasks (id, host_id, property_id, type, status, scheduled_date, assignee_id, completed_at)
values (pg_temp.u(10), pg_temp.a(), 900129001, 'cleaning', 'done', current_date - 1, pg_temp.anna(),
        now() - interval '1 day');
insert into public.task_steps (id, host_id, task_id, type, sort_order, required, payload, completed_at)
values (pg_temp.u(11), pg_temp.a(), pg_temp.u(10), 'cleaner_comment', 1, false,
        '{"text": "COMMENT-TEXT-MARK the chair leg"}', now() - interval '1 day');
insert into public.issue_facts (host_id, property_id, theme, layer, month, week, task_step_id, origin, detector)
values (pg_temp.a(), 900129001, 'furniture', 'found_at_work',
        date_trunc('month', now() at time zone 'Europe/Prague')::date,
        date_trunc('week', now() at time zone 'Europe/Prague')::date, pg_temp.u(11), 'stream', 'dict-v1');
insert into public.issue_facts (id, host_id, property_id, theme, layer, severity, month, week, channel, origin,
                                detector, conversation_key)
values (pg_temp.u(12), pg_temp.a(), 900129001, 'furniture', 'guest_message', 'normal',
        date_trunc('month', now() at time zone 'Europe/Prague')::date,
        date_trunc('week', now() at time zone 'Europe/Prague')::date, 'airbnb', 'message', 'test-1',
        repeat('ab', 32));
-- The review is linked to the cleaning before its stay: the panel shows it, the API never.
insert into public.review_cleaning_links (signal_id, host_id, family_id, task_id, link_kind, gap_days, channel,
                                          ratings, keep_until)
values (pg_temp.u(501), pg_temp.a(), 900129001, pg_temp.u(10), 'found', 0, 'booking', '{"comfort": 4}',
        current_date + 300);

-- Flat 3: two reviews of furniture, one «плохо» in comfort (Booking 5 and less); another company's.
select pg_temp.review(3, 900129003, 'furniture', 1, '{"comfort": 2}') \gset r3_
select pg_temp.review(4, 900129003, 'furniture', 2, '{"comfort": 8}') \gset r4_
select pg_temp.review(9, 900129009, 'furniture', 1, '{"comfort": 2}', false,
                      'cb000000-0000-4000-8000-00000000000b') \gset r9_

-- The cases: House 1 furniture (new), Flat 3 furniture (returned twice), and Bob's.
update public.hosts set property_cases_since = current_date where id = pg_temp.a();
insert into public.property_cases (id, host_id, family_id, theme, area, state, severity, critical, opened_at,
                                   opened_by_rule, first_signal_on, evaluated_at, returns, last_returned_at)
values
  (pg_temp.u(20), pg_temp.a(), 900129001, 'furniture', 'comfort', 'new', 'high', true, now() - interval '30 days',
   'task', pg_temp.month_ago(1) + 9, now(), 0, null),
  (pg_temp.u(21), pg_temp.a(), 900129003, 'furniture', 'comfort', 'returned', 'normal', false,
   now() - interval '60 days', 'repeat', pg_temp.month_ago(2) + 9, now(), 2, now() - interval '5 days'),
  (pg_temp.u(29), 'cb000000-0000-4000-8000-00000000000b', 900129009, 'furniture', 'comfort', 'new', 'normal',
   false, now() - interval '10 days', 'review', pg_temp.month_ago(1) + 9, now(), 0, null);
insert into public.property_case_links (case_id, host_id, problem_id, signal_id, task_step_id, issue_fact_id,
                                        unit_kind, is_signal, is_work, signal_on, link_source, caused_return)
values
  (pg_temp.u(20), pg_temp.a(), pg_temp.u(1), null, null, null, 'task', true, true, current_date - 2, 'auto', false),
  (pg_temp.u(20), pg_temp.a(), null, pg_temp.u(501), null, null, 'review', true, false,
   pg_temp.month_ago(1) + 7, 'auto', false),
  (pg_temp.u(20), pg_temp.a(), null, null, pg_temp.u(11), null, 'comment', true, false,
   date_trunc('week', now() at time zone 'Europe/Prague')::date, 'auto', false),
  (pg_temp.u(20), pg_temp.a(), null, null, null, pg_temp.u(12), 'message', true, false,
   date_trunc('week', now() at time zone 'Europe/Prague')::date, 'auto', false),
  (pg_temp.u(21), pg_temp.a(), null, pg_temp.u(503), null, null, 'review', true, false,
   pg_temp.month_ago(1) + 7, 'auto', true);
-- The night notes a review's id and the day it speaks of in its journal: the API must not.
insert into public.property_case_events (case_id, host_id, kind, at, params) values
  (pg_temp.u(20), pg_temp.a(), 'signal', now() - interval '1 day',
   jsonb_build_object('unit', 'review', 'signal_id', pg_temp.u(501), 'day', '2026-11-09',
                      'issue_fact_id', pg_temp.u(12), 'task_step_id', pg_temp.u(11)));
-- A critical case long closed: its flag no longer weighs in the priority.
insert into public.property_cases (id, host_id, family_id, theme, area, state, severity, critical, opened_at,
                                   opened_by_rule, first_signal_on, evaluated_at, resolved_at, resolved_note)
values (pg_temp.u(22), pg_temp.a(), 900129003, 'kettle', 'tech', 'resolved', 'high', true,
        now() - interval '200 days', 'task', current_date - 200, now(), now() - interval '150 days', 'ok');

set local session_replication_role = origin;

-- ---------------------------------------------------------------------------------- the priority
select pg_temp.check('priority: the weights are written once',
  (public.quality_priority_weights() ->> 'critical') || (public.quality_priority_weights() ->> 'signals_cap'), '410');
select pg_temp.check('priority: critical 4 + signals capped at 10 + 2 returns × 2 + scores 3 + stuck 3 = 24',
  public.quality_theme_priority(true, true, 12, 2, true, true) ->> 'score', '24');
select pg_temp.check('priority: an urgent signal without a critical one counts 2, three signals 3',
  public.quality_theme_priority(false, true, 3, 0, false, false),
  '{"score": 5, "parts": {"stuck": 0, "scores": 0, "returns": 0, "signals": 3, "critical": 2}}'::jsonb);
select pg_temp.check('priority: nothing is zero', public.quality_theme_priority(null, null, null, null, null, null) ->> 'score', '0');
select pg_temp.check('top score: 10 of 2–10 on either channel, nothing without a channel',
  public.review_score_is_top('airbnb', 10)::text || public.review_score_is_top('booking', 9.5)::text
    || public.review_score_is_top(null, 10)::text, 'truefalsefalse');

-- ---------------------------------------------------------------------------------- a theme's sources
select pg_temp.as_user(pg_temp.ada());
select public.quality_theme_sources('furniture', 900129001, '12m') as house \gset
select pg_temp.check('sources: the hidden review and the chat (chats are off) are left out; the rest counted',
  (:'house'::jsonb ->> 'total')::integer, 3);
select pg_temp.check('sources: newest first — yesterday''s comment, the task of two days, the review',
  (select string_agg(x ->> 'kind', ',' order by n) from jsonb_array_elements(:'house'::jsonb -> 'rows') with ordinality t(x, n)),
  'comment,task,review');
select pg_temp.check('sources: each names the layer its theme line counts it in, and its city',
  (select string_agg(x ->> 'kind' || ':' || (x ->> 'layer'), ',' order by n) || ' ' || min(x ->> 'city')
   from jsonb_array_elements(:'house'::jsonb -> 'rows') with ordinality t(x, n)),
  'comment:found,task:reported,review:reviews Praha');
select pg_temp.check('sources: a review keeps its month, never a day',
  (select x ->> 'precision' || ' ' || (x ->> 'on' = pg_temp.month_ago(1)::text)::text
   from jsonb_array_elements(:'house'::jsonb -> 'rows') x where x ->> 'kind' = 'review'), 'month true');
select pg_temp.check('sources: a task its day, its room and category, its title for the office',
  (select x ->> 'precision' || ' ' || (x ->> 'room_name') || ' ' || (x ->> 'category_name') || ' '
          || (x -> 'task' ->> 'title')
   from jsonb_array_elements(:'house'::jsonb -> 'rows') x where x ->> 'kind' = 'task'),
  'day House 1 room A Broken chair TASK-TITLE-MARK chair');
select pg_temp.check('sources: a review shows its area''s aspects only, the card''s subject, its task and cleaning',
  (select (x -> 'aspects')::text || ' ' || (x ->> 'subject') || ' ' || (x -> 'task' ->> 'id') || ' '
          || (x -> 'cleaning' ->> 'id')
   from jsonb_array_elements(:'house'::jsonb -> 'rows') x where x ->> 'kind' = 'review'),
  '{"comfort": 4} furniture ' || pg_temp.u(2) || ' ' || pg_temp.u(10));
select pg_temp.check('sources: a comment points to its cleaning, not to its words',
  (select (x -> 'cleaning' ->> 'id') || ' ' || (x::text like '%COMMENT-TEXT-MARK%')::text
   from jsonb_array_elements(:'house'::jsonb -> 'rows') x where x ->> 'kind' = 'comment'),
  pg_temp.u(10) || ' false');
select pg_temp.check('sources: no guest''s words reach the panel either',
  :'house' like '%SECRET%', false);
select pg_temp.check('sources: the place''s cases come along',
  (select string_agg(c ->> 'state', ',') from jsonb_array_elements(:'house'::jsonb -> 'cases') c), 'new');

-- Reception reads the sources, but the cleaning before a stay is the managers' alone (20261128120000).
select pg_temp.as_user(pg_temp.rita());
select pg_temp.check('sources: reception reads the review, never the cleaning before its stay',
  (select count(*)::text || ' ' || bool_or(jsonb_typeof(x -> 'cleaning') = 'object')::text
   from jsonb_array_elements(public.quality_theme_sources('furniture', 900129001, '12m') -> 'rows') x
   where x ->> 'kind' = 'review'), '1 false');
select pg_temp.check('case: reception reads a case''s review without the cleaning before its stay',
  (select count(*)::text || ' ' || bool_or(jsonb_typeof(x -> 'cleaning') = 'object')::text
   from jsonb_array_elements(public.property_case_detail(pg_temp.u(20)) -> 'sources') x
   where x ->> 'kind' = 'review'), '1 false');
select pg_temp.check('sources: reception still sees the cleaning a comment was written in',
  (select x -> 'cleaning' ->> 'id'
   from jsonb_array_elements(public.quality_theme_sources('furniture', 900129001, '12m') -> 'rows') x
   where x ->> 'kind' = 'comment'), pg_temp.u(10)::text);
select pg_temp.as_user(pg_temp.ada());

select pg_temp.office();
insert into public.signal_settings (host_id, kind, messages_enabled) values (pg_temp.a(), 'message', true)
on conflict (host_id, kind) do update set messages_enabled = true;
select pg_temp.as_user(pg_temp.ada());
select pg_temp.check('sources: with chats shown, the chat is a source with its week',
  (select x ->> 'precision' || ' ' || (x ->> 'channel')
   from jsonb_array_elements(public.quality_theme_sources('furniture', 900129001, '12m') -> 'rows') x
   where x ->> 'kind' = 'message'), 'week airbnb');
select pg_temp.check('sources: a short window reads the weeks of 90 days: the month-old review is out',
  (select string_agg(x ->> 'kind', ',' order by x ->> 'kind')
   from jsonb_array_elements(public.quality_theme_sources('furniture', 900129001, '14d') -> 'rows') x),
  'comment,message,task');
select pg_temp.check('sources: the portfolio holds every house of the company, not another company''s',
  (select string_agg(distinct x ->> 'property_id', ',')
   from jsonb_array_elements(public.quality_theme_sources('furniture', null, '12m') -> 'rows') x),
  '900129001,900129003');
select pg_temp.check('sources: another company''s place is none',
  public.quality_theme_sources('furniture', 900129009, '12m'), null::jsonb);
select pg_temp.check('sources: an unknown theme is refused',
  pg_temp.refusal($$select public.quality_theme_sources('nonsense', null, '12m')$$), 'serverErrors.qualityThemeUnknown');
select pg_temp.as_user(pg_temp.anna());
select pg_temp.check('sources: a cleaner reads none',
  pg_temp.refusal($$select public.quality_theme_sources('furniture', 900129001, '12m')$$), 'serverErrors.managerOnly');
select pg_temp.check('portfolio: a cleaner reads none',
  pg_temp.refusal($$select public.quality_theme_places('furniture')$$), 'serverErrors.managerOnly');
select pg_temp.check('overview: a cleaner reads none',
  pg_temp.refusal($$select public.property_cases_overview()$$), 'serverErrors.managerOnly');

-- ---------------------------------------------------------------------------------- a case
select pg_temp.as_user(pg_temp.ada());
select public.property_case_detail(pg_temp.u(20)) as detail \gset
select pg_temp.check('case: its sources are its links, the newest first',
  (select string_agg(x ->> 'kind', ',' order by n) from jsonb_array_elements(:'detail'::jsonb -> 'sources') with ordinality t(x, n)),
  'comment,task,message,review');
select pg_temp.check('case: the first signal is a month (a review), the last a day',
  (:'detail'::jsonb -> 'first_signal' ->> 'precision') || ' ' || (:'detail'::jsonb -> 'last_signal' ->> 'precision'),
  'month day');
select pg_temp.check('case: its signals by kind',
  :'detail'::jsonb -> 'by_kind', '{"task": 1, "score": 0, "review": 1, "comment": 1, "message": 1}'::jsonb);
select pg_temp.check('case: what exactly — the subject, the category, the room',
  (:'detail'::jsonb -> 'detail' -> 'subjects')::text || ' ' || (:'detail'::jsonb -> 'detail' -> 'categories' -> 0 ->> 'name')
    || ' ' || (:'detail'::jsonb -> 'detail' -> 'rooms' -> 0 ->> 'name'),
  '["furniture"] Broken chair House 1 room A');
select pg_temp.check('case: its work, with who and the photos',
  (:'detail'::jsonb -> 'work_items' -> 0 ->> 'title') || ' ' || (:'detail'::jsonb -> 'work_items' -> 0 ->> 'photos'),
  'TASK-TITLE-MARK chair 0');
select pg_temp.check('case: its place by name', :'detail'::jsonb ->> 'place_name', 'House 1');

select public.property_cases_overview() as overview \gset
select pg_temp.check('overview: the start day and the current cases of the company alone',
  (:'overview'::jsonb ->> 'since' = current_date::text)::text || ' '
    || (select string_agg(c ->> 'state' || ':' || (c ->> 'returns'), ',' order by c ->> 'property_id', c ->> 'state')
        from jsonb_array_elements(:'overview'::jsonb -> 'cases') c),
  'true new:0,resolved:0,returned:2');

-- ---------------------------------------------------------------------------------- the portfolio's theme
select public.quality_theme_places('furniture') as places \gset
select pg_temp.check('portfolio: each house with the theme, the highest priority first',
  (select string_agg(x ->> 'property_id', ',' order by n)
   from jsonb_array_elements(:'places'::jsonb -> 'places') with ordinality t(x, n)),
  (select string_agg(x ->> 'property_id', ',' order by (x -> 'priority' ->> 'score')::integer desc,
                     (x ->> 'signals_12m')::integer desc)
   from jsonb_array_elements(:'places'::jsonb -> 'places') x));
select pg_temp.check('portfolio: House 1 — a critical task of 90 days counts 4',
  (select x -> 'priority' -> 'parts' ->> 'critical' from jsonb_array_elements(:'places'::jsonb -> 'places') x
   where x ->> 'property_id' = '900129001'), '4');
select pg_temp.check('portfolio: Flat 3 — two returns count 4',
  (select x -> 'priority' -> 'parts' ->> 'returns' from jsonb_array_elements(:'places'::jsonb -> 'places') x
   where x ->> 'property_id' = '900129003'), '4');
select pg_temp.check('portfolio: scores of the theme''s aspects, the hidden review left out',
  (select x ->> 'rated' || '/' || (x ->> 'bad') || '/' || (x ->> 'top')
   from jsonb_array_elements(:'places'::jsonb -> 'places') x where x ->> 'property_id' = '900129003'), '2/1/0');
select pg_temp.check('portfolio: a critical case long resolved adds no criticality',
  (select coalesce(x -> 'priority' -> 'parts' ->> 'critical', '0') || ' ' || (x -> 'case' ->> 'state')
   from jsonb_array_elements(public.quality_theme_places('kettle') -> 'places') x
   where x ->> 'property_id' = '900129003'), '0 resolved');
select pg_temp.check('portfolio: the portfolio''s own scores and the weights come along',
  (:'places'::jsonb -> 'portfolio' ->> 'rated') || ' ' || (:'places'::jsonb -> 'weights' ->> 'stuck'), '3 3');

-- ---------------------------------------------------------------------------------- a task from a case
select public.create_property_case_task(pg_temp.u(20), pg_temp.u(30), 'Fix the chair', null, 'normal', null, null,
                                        null) as made \gset
select pg_temp.office();
select pg_temp.check('task: on the case''s house, with its theme by hand',
  (select p.property_id::text || ' ' || t.theme || ' ' || t.source from public.problems p
   join public.problem_themes t on t.problem_id = p.id where p.id = pg_temp.u(30)), '900129001 furniture manual');
select pg_temp.check('task: linked to the case by hand',
  (select string_agg(l.link_source || ':' || l.excluded::text, ',') from public.property_case_links l
   where l.problem_id = pg_temp.u(30)), 'manual:false');
select pg_temp.check('task: one line in the journal',
  (select count(*)::integer from public.property_case_events e
   where e.case_id = pg_temp.u(20) and e.params ->> 'problem_id' = pg_temp.u(30)::text), 1);
select pg_temp.as_user(pg_temp.ada());
select public.create_property_case_task(pg_temp.u(20), pg_temp.u(30), 'Fix the chair', null, 'normal', null, null,
                                        null) \gset again_
select pg_temp.office();
select pg_temp.check('task: a repeat makes nothing and writes nothing',
  (select count(*)::integer from public.problems where id = pg_temp.u(30))::text || ' '
    || (select count(*)::integer from public.property_case_events e
        where e.case_id = pg_temp.u(20) and e.params ->> 'problem_id' = pg_temp.u(30)::text)::text, '1 1');
select pg_temp.check('task: the answer names the task', :'made'::jsonb ->> 'created_task_id', pg_temp.u(30)::text);
select pg_temp.as_user(pg_temp.ada());
select pg_temp.check('task: another company''s case is not found',
  pg_temp.refusal($$select public.create_property_case_task('cb200029-0000-4000-8000-000000000000',
                    gen_random_uuid(), 'x')$$), 'serverErrors.caseNotFound');
select pg_temp.as_user(pg_temp.anna());
select pg_temp.check('task: a cleaner makes none from a case',
  pg_temp.refusal($$select public.create_property_case_task('cb200020-0000-4000-8000-000000000000',
                    gen_random_uuid(), 'x')$$), 'serverErrors.managerOnly');

-- ---------------------------------------------------------------------------------- API v1
select pg_temp.office();
select (public.create_api_key(pg_temp.ada(), 'Read', 'woom_qreaAAA', pg_temp.d('q-read'), 'read_only')) ->> 'id' as key_1 \gset
select (public.create_api_key(pg_temp.ada(), 'Operator', 'woom_qopeAAA', pg_temp.d('q-oper'), 'operator')) ->> 'id' as key_2 \gset
select (public.create_api_key(pg_temp.ada(), 'Tasks only', 'woom_qtasAAA', pg_temp.d('q-tasks'), 'custom',
                              '{tasks:read}')) ->> 'id' as key_3 \gset
select (public.create_api_key(pg_temp.ada(), 'Decide only', 'woom_qdecAAA', pg_temp.d('q-dec'), 'custom',
                              '{quality:read,quality:decide}')) ->> 'id' as key_4 \gset
select (public.create_api_key(pg_temp.ada(), 'Flat 3', 'woom_qhouAAA', pg_temp.d('q-house'), 'operator', '{}',
                              '{900129003}')) ->> 'id' as key_5 \gset
select (public.create_api_key(pg_temp.bob(), 'B', 'woom_qbobAAA', pg_temp.d('q-b'), 'read_only')) ->> 'id' as key_6 \gset

select public.api_v1_list_cases(pg_temp.d('q-read')) as cases \gset
select pg_temp.check('api: «read only» lists the company''s open cases, oldest first',
  (select string_agg(x ->> 'property_id' || ':' || (x ->> 'state'), ',' order by n)
   from jsonb_array_elements(:'cases'::jsonb) with ordinality t(x, n)),
  -- House 1 has moved on since: the task made from its case above is at work by now.
  (select string_agg(c.family_id || ':' || c.state, ',' order by c.opened_at, c.id) from public.property_cases c
   where c.host_id = pg_temp.a() and c.is_current and c.state in ('new', 'in_work', 'watching', 'returned')));
select pg_temp.check('api: …and those are Flat 3''s and House 1''s',
  (select string_agg(x ->> 'property_id', ',' order by n)
   from jsonb_array_elements(:'cases'::jsonb) with ordinality t(x, n)), '900129003,900129001');
select pg_temp.check('api: a case answers no office comment and no names',
  (select bool_or(x ? 'office_note' or x ? 'decided_by_name' or x ? 'place_name' or x ? 'work_items')
   from jsonb_array_elements(:'cases'::jsonb) x), false);
select pg_temp.check('api: by state and stuck',
  jsonb_array_length(public.api_v1_list_cases(pg_temp.d('q-read'), p_state => '{returned}')), 1);
select pg_temp.check('api: an unknown theme is a 400',
  pg_temp.refusal($$select public.api_v1_list_cases(pg_temp.d('q-read'), p_theme => 'nonsense')$$),
  'api:invalid-request');
select pg_temp.check('api: a key without quality:read reads no case',
  pg_temp.refusal($$select public.api_v1_list_cases(pg_temp.d('q-tasks'))$$), 'api:insufficient-scope');
select pg_temp.check('api: a key of one house lists its cases alone',
  (select string_agg(x ->> 'property_id', ',') from jsonb_array_elements(public.api_v1_list_cases(pg_temp.d('q-house'))) x),
  '900129003');
select pg_temp.check('api: a key of one house finds no other house''s case',
  pg_temp.refusal($$select public.api_v1_get_case(pg_temp.d('q-house'), 'cb200020-0000-4000-8000-000000000000')$$),
  'api:not-found');
select pg_temp.check('api: another company''s case is not found',
  pg_temp.refusal($$select public.api_v1_get_case(pg_temp.d('q-b'), 'cb200020-0000-4000-8000-000000000000')$$),
  'api:not-found');

select public.api_v1_get_case(pg_temp.d('q-read'), pg_temp.u(20)) as one \gset
select pg_temp.check('api: a case with its journal and its sources',
  (jsonb_array_length(:'one'::jsonb -> 'sources') > 0 and :'one'::jsonb ? 'events')::text, 'true');
select pg_temp.check('api: the journal names no review, chat label, step or day of a stay',
  (select bool_or(e -> 'params' ?| array['signal_id', 'issue_fact_id', 'task_step_id', 'day'])
   from jsonb_array_elements(:'one'::jsonb -> 'events') e), false);
select pg_temp.check('api: the journal keeps its codes',
  (select bool_or(e -> 'params' ->> 'unit' = 'review') from jsonb_array_elements(:'one'::jsonb -> 'events') e
   where e ->> 'kind' = 'signal'), true);
select pg_temp.check('api: a source is metadata — no signal id, no cleaning of a review, no title',
  (select bool_or(x ? 'signal_id' or x ? 'title' or x ? 'task' or x ? 'cleaning' or x ? 'property_name'
                  or (x ->> 'kind' = 'review' and x ->> 'cleaning_id' is not null))
   from jsonb_array_elements(:'one'::jsonb -> 'sources') x), false);
select pg_temp.check('api: a comment points to its cleaning by id',
  (select x ->> 'cleaning_id' from jsonb_array_elements(:'one'::jsonb -> 'sources') x where x ->> 'kind' = 'comment'),
  pg_temp.u(10)::text);

select public.api_v1_list_case_sources(pg_temp.d('q-read'), pg_temp.u(20), '{review,task}') as src \gset
select pg_temp.check('api: a case''s sources by kind',
  (select string_agg(x ->> 'kind', ',' order by x ->> 'kind') from jsonb_array_elements(:'src'::jsonb) x),
  -- The tasks the new task's theme took in with it (the night's rule) are the case's too.
  (select string_agg(r.src ->> 'kind', ',' order by r.src ->> 'kind') from public.property_case_source_rows(pg_temp.u(20)) r
   where r.src ->> 'kind' in ('review', 'task')));
select public.api_v1_list_quality_themes(pg_temp.d('q-read'), 'furniture') as themes \gset
select pg_temp.check('api: a theme with its houses and their priority, no names',
  (select jsonb_array_length(t -> 'places')::text || ' ' || bool_or(p ? 'name' or p ? 'city')::text
   from jsonb_array_elements(:'themes'::jsonb) t, jsonb_array_elements(t -> 'places') p group by t), '2 false');
select public.api_v1_list_quality_sources(pg_temp.d('q-read'), 'furniture') as tsrc \gset
select pg_temp.check('api: a theme''s sources across the houses, the newest first',
  (select count(*)::integer from jsonb_array_elements(:'tsrc'::jsonb)), 6);
select pg_temp.check('api: a key of one house reads its sources alone',
  (select string_agg(distinct x ->> 'property_id', ',')
   from jsonb_array_elements(public.api_v1_list_quality_sources(pg_temp.d('q-house'), 'furniture')) x), '900129003');
select pg_temp.check('api: a theme''s sources need a theme',
  pg_temp.refusal($$select public.api_v1_list_quality_sources(pg_temp.d('q-read'), null)$$), 'api:invalid-request');

-- Nothing of a guest, a title or a name anywhere in what API v1 answers.
select pg_temp.check('api: no guest''s words, title, name or comment in any answer',
  (select bool_or(a like '%SECRET%' or a like '%TASK-TITLE-MARK%' or a like '%TASK-DESC-MARK%'
                  or a like '%COMMENT-TEXT-MARK%' or a like '%Anna%' or a like '%Ada%' or a like '%House 1%'
                  or a like '%' || pg_temp.u(501)::text || '%')
   from unnest(array[:'cases', :'one', :'src', :'themes', :'tsrc']) a), false);

-- Decisions.
select pg_temp.check('api: «read only» decides nothing',
  pg_temp.refusal($$select public.api_v1_decide_case(pg_temp.d('q-read'), 'k1', pg_temp.d('h1'), 'cb200020-0000-4000-8000-000000000000',
                    'dismiss', 'false_signal')$$), 'api:insufficient-scope');
select public.api_v1_decide_case(pg_temp.d('q-oper'), 'k2', pg_temp.d('h2'), pg_temp.u(21), 'accept', 'planned_later',
                                 current_date + 30) as decided \gset
select pg_temp.check('api: the operator accepts without a fix, as its maker',
  (:'decided'::jsonb -> 'body' ->> 'state') || ' ' || (:'decided'::jsonb -> 'body' ->> 'decided_by'),
  'accepted ' || pg_temp.ada());
select pg_temp.check('api: the same key again answers the same',
  (public.api_v1_decide_case(pg_temp.d('q-oper'), 'k2', pg_temp.d('h2'), pg_temp.u(21), 'accept', 'planned_later',
                             current_date + 30) -> 'body' ->> 'state'), 'accepted');
select pg_temp.check('api: an unknown reason is a 400',
  pg_temp.refusal($$select public.api_v1_decide_case(pg_temp.d('q-oper'), 'k3', pg_temp.d('h3'), 'cb200021-0000-4000-8000-000000000000',
                    'dismiss', 'nonsense')$$), '22P02');
select pg_temp.check('api: an action the API does not offer is a 400',
  pg_temp.refusal($$select public.api_v1_decide_case(pg_temp.d('q-oper'), 'k4', pg_temp.d('h4'), 'cb200021-0000-4000-8000-000000000000',
                    'resolve')$$), 'api:invalid-request');
select pg_temp.check('api: a decided case is refused by the panel''s rule',
  pg_temp.refusal($$select public.api_v1_decide_case(pg_temp.d('q-oper'), 'k5', pg_temp.d('h5'), 'cb200021-0000-4000-8000-000000000000',
                    'dismiss', 'false_signal')$$), 'serverErrors.caseDecided');

select public.api_v1_unlink_case_task(pg_temp.d('q-oper'), 'k6', pg_temp.d('h6'), pg_temp.u(20), pg_temp.u(1))
  \gset unlinked_
select pg_temp.check('api: unlink a task, by hand',
  (select l.excluded::text || ' ' || l.link_source from public.property_case_links l
   where l.problem_id = pg_temp.u(1) and l.case_id = pg_temp.u(20)), 'true manual');
select public.api_v1_link_case_task(pg_temp.d('q-oper'), 'k7', pg_temp.d('h7'), pg_temp.u(20), pg_temp.u(1)) \gset linked_
select pg_temp.check('api: link it back, by hand',
  (select l.excluded::text || ' ' || l.link_source from public.property_case_links l
   where l.problem_id = pg_temp.u(1) and l.case_id = pg_temp.u(20)), 'false manual');

select pg_temp.check('api: a task from a case needs tasks:create too',
  pg_temp.refusal($$select public.api_v1_create_case_task(pg_temp.d('q-dec'), 'k8', pg_temp.d('h8'),
                    'cb200020-0000-4000-8000-000000000000', 'x')$$), 'api:insufficient-scope');
select public.api_v1_create_case_task(pg_temp.d('q-oper'), 'k9', pg_temp.d('h9'), pg_temp.u(20), 'Glue the chair', null,
                                      'critical') as created \gset
select pg_temp.check('api: the operator makes a task from a case: critical, the case''s theme, linked',
  (select p.priority::text || ' ' || p.critical::text || ' ' || t.theme || ' ' || l.link_source
   from public.problems p join public.problem_themes t on t.problem_id = p.id
   join public.property_case_links l on l.problem_id = p.id and l.case_id = pg_temp.u(20)
   where p.id = (:'created'::jsonb -> 'body' ->> 'task_id')::uuid), 'high true furniture manual');
select pg_temp.check('api: a task is answered 201 with its id and the case',
  (:'created'::jsonb ->> 'status') || ' ' || (:'created'::jsonb -> 'body' -> 'case' ->> 'id'), '201 ' || pg_temp.u(20));

-- ---------------------------------------------------------------------------------- who may call what
select pg_temp.check('rights: the operations are service_role''s, the panel''s the office''s, the helpers nobody''s',
  (select string_agg(f || ':' || r, ' ' order by f, r)
   from unnest(array[
          'public.api_v1_list_cases(text, bigint, text, text[], boolean, text, boolean, timestamptz, uuid, integer)',
          'public.api_v1_get_case(text, uuid)',
          'public.api_v1_list_case_sources(text, uuid, text[], text[])',
          'public.api_v1_list_quality_themes(text, text, bigint)',
          'public.api_v1_list_quality_sources(text, text, bigint, text, text[], text[], date, text, integer)',
          'public.api_v1_decide_case(text, text, text, uuid, text, text, date, integer)',
          'public.api_v1_link_case_task(text, text, text, uuid, uuid)',
          'public.api_v1_unlink_case_task(text, text, text, uuid, uuid)',
          'public.api_v1_create_case_task(text, text, text, uuid, text, text, text, uuid, date)',
          'public.property_cases_overview()',
          'public.quality_theme_sources(text, bigint, text)',
          'public.quality_theme_places(text)',
          'public.create_property_case_task(uuid, uuid, text, text, public.problem_priority, boolean, uuid, date)',
          'public.quality_theme_source_rows(uuid, bigint, text, text, date)',
          'public.property_case_source_rows(uuid)',
          'public.quality_theme_board(uuid, text, bigint)',
          'public.api_quality_source_json(jsonb)',
          'public.api_quality_case_detail_json(uuid)',
          'public.quality_theme_priority(boolean, boolean, integer, integer, boolean, boolean)']) f,
        unnest(array['anon', 'authenticated', 'service_role']) r
   where has_function_privilege(r, f, 'execute') is distinct from
         case when f like 'public.api\_v1\_%' then r = 'service_role'
              when f in ('public.property_cases_overview()', 'public.quality_theme_sources(text, bigint, text)',
                         'public.quality_theme_places(text)',
                         'public.create_property_case_task(uuid, uuid, text, text, public.problem_priority, boolean, uuid, date)')
                then r = 'authenticated'
              else false end
     -- A panel function's service_role grant is the stack's default (hosted and local differ), as for
     -- every panel function: only anon and authenticated are this migration's to say.
     and not (r = 'service_role'
              and f in ('public.property_cases_overview()', 'public.quality_theme_sources(text, bigint, text)',
                        'public.quality_theme_places(text)',
                        'public.create_property_case_task(uuid, uuid, text, text, public.problem_priority, boolean, uuid, date)'))),
  null::text);
select pg_temp.check('rights: the scopes are registered: read is ordinary, decide an operator''s write',
  (select string_agg(id || ':' || action || ':' || sensitivity || ':' || operator::text, ' ' order by id)
   from public.api_scopes where scope_group = 'quality'),
  'quality:decide:write:normal:true quality:read:read:normal:false');

rollback;
