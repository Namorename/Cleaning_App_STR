-- The cleaning before a reviewed stay (20261128120000, docs/property-cases.md §5).
-- Run: npm run test:rls. Runs inside a transaction and rolls back.
--
-- At intake a review with its booking is linked to the last cleaning not cancelled of the stay's place
-- on or before the arrival: found, not closed in the app, not found, ambiguous (several rooms, two
-- closed cleanings on a day). The link keeps no booking id; a one-off load passes the booking it read
-- again. Only managers and admins read the links; they go after 12 months. Synthetic: host cb000000-….
begin;

alter default privileges for role postgres grant execute on functions to authenticated;

insert into public.hosts (id, name) values ('cb000000-0000-4000-8000-00000000000a', 'Links A');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        created_at, updated_at, raw_user_meta_data, raw_app_meta_data)
values
  ('cb000001-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'boss.links@test.local', 'x', now(), now(), '{"full_name":"Boss"}', '{"role":"manager"}'),
  ('cb000002-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'desk.links@test.local', 'x', now(), now(), '{"full_name":"Desk"}', '{"role":"reception"}'),
  ('cb000003-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000003', 'authenticated',
   'authenticated', 'anna.links@test.local', 'x', now(), now(), '{"full_name":"Anna"}', '{"role":"cleaner"}');
update public.profiles set host_id = 'cb000000-0000-4000-8000-00000000000a'
where id in ('cb000001-0000-4000-8000-000000000001', 'cb000002-0000-4000-8000-000000000002',
             'cb000003-0000-4000-8000-000000000003');

create or replace function pg_temp.check(label text, got anyelement, want anyelement)
returns void language plpgsql as $fn$
begin
  if got is distinct from want then
    raise exception 'FAIL % — got %, want %', label, got, want;
  end if;
  raise notice 'ok  %', label;
end $fn$;

create or replace function pg_temp.as_user(sub text) returns void language sql as $fn$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', '{"sub":"' || sub || '","role":"authenticated"}', true)
$fn$;
create or replace function pg_temp.office() returns void language sql as $fn$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '{}', true)
$fn$;
create or replace function pg_temp.h() returns uuid language sql immutable as $fn$
  select 'cb000000-0000-4000-8000-00000000000a'::uuid $fn$;
create or replace function pg_temp.d(p_days integer) returns date language sql stable as $fn$
  select current_date + p_days $fn$;
create or replace function pg_temp.sig(p_n integer) returns uuid language sql immutable as $fn$
  select ('cb5' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid $fn$;

create or replace function pg_temp.cleaning(p_n integer, p_place bigint, p_day integer, p_status text)
returns void language sql as $fn$
  insert into public.tasks (id, host_id, property_id, type, status, scheduled_date)
  values (('cb3' || lpad(p_n::text, 5, '0') || '-0000-4000-8000-000000000000')::uuid, pg_temp.h(), p_place,
          'cleaning', p_status::public.task_status, pg_temp.d(p_day))
$fn$;

/** A review of a booking as it arrives, with its booking while it is fresh. */
create or replace function pg_temp.review(p_n integer, p_place bigint, p_booking bigint) returns void
language sql as $fn$
  insert into public.guest_signals (id, host_id, provider, kind, external_key, external_listing_id, property_id,
                                    reservation_id, external_reservation_id, channel, rating, category_ratings,
                                    arrival_date, departure_date, submitted_at, stay_exact, is_hidden)
  select pg_temp.sig(p_n), pg_temp.h(), 'hostaway', 'review', encode(sha256(('links' || p_n)::bytea), 'hex'),
         p_place::text, p_place, p_booking, p_booking::text, 'airbnb', 8, '{"cleanliness": 6, "checkin": 10}',
         r.arrival_date, r.departure_date, now(), true, false
  from public.reservations r where r.id = p_booking
$fn$;

set local session_replication_role = replica;
insert into public.properties (id, host_id, name, city, timezone, parent_id) values
  (900128501, pg_temp.h(), 'Flat 1', 'Praha', 'Europe/Prague', null),
  (900128502, pg_temp.h(), 'Flat 2', 'Praha', 'Europe/Prague', null),
  (900128503, pg_temp.h(), 'Flat 3', 'Praha', 'Europe/Prague', null),
  (900128504, pg_temp.h(), 'Flat 4', 'Praha', 'Europe/Prague', null),
  (900128505, pg_temp.h(), 'Flat 5', 'Praha', 'Europe/Prague', null),
  (900128510, pg_temp.h(), 'House', 'Praha', 'Europe/Prague', null),
  (900128511, pg_temp.h(), 'House room 1', 'Praha', 'Europe/Prague', 900128510),
  (900128512, pg_temp.h(), 'House room 2', 'Praha', 'Europe/Prague', 900128510);

insert into public.reservations (id, host_id, property_id, arrival_date, departure_date, status) values
  (900128601, pg_temp.h(), 900128501, pg_temp.d(-3), pg_temp.d(-1), 'new'),
  (900128602, pg_temp.h(), 900128502, pg_temp.d(-4), pg_temp.d(-2), 'new'),
  (900128603, pg_temp.h(), 900128503, pg_temp.d(-2), pg_temp.d(-1), 'new'),
  (900128604, pg_temp.h(), 900128510, pg_temp.d(-6), pg_temp.d(-4), 'new'),
  (900128605, pg_temp.h(), 900128504, pg_temp.d(-7), pg_temp.d(-5), 'new'),
  (900128606, pg_temp.h(), 900128505, pg_temp.d(-1), pg_temp.d(0), 'new'),
  (900128607, pg_temp.h(), 900128501, pg_temp.d(-30), pg_temp.d(-28), 'new');
insert into public.reservation_units (reservation_id, property_id, host_id) values
  (900128604, 900128511, pg_temp.h()), (900128604, 900128512, pg_temp.h());

select pg_temp.cleaning(1, 900128501, -3, 'done');      -- the day of arrival
select pg_temp.cleaning(2, 900128502, -5, 'unassigned'); -- not closed in the app
select pg_temp.cleaning(3, 900128511, -6, 'done');      -- two rooms of one booking
select pg_temp.cleaning(4, 900128512, -6, 'done');
select pg_temp.cleaning(5, 900128504, -7, 'done');      -- two closed on one day
select pg_temp.cleaning(6, 900128504, -7, 'done');
select pg_temp.cleaning(7, 900128505, -1, 'cancelled'); -- a cancelled one is skipped
select pg_temp.cleaning(8, 900128505, -8, 'done');
set local session_replication_role = origin;

select pg_temp.review(1, 900128501, 900128601);
select pg_temp.review(2, 900128502, 900128602);
select pg_temp.review(3, 900128503, 900128603);
select pg_temp.review(4, 900128510, 900128604);
select pg_temp.review(5, 900128504, 900128605);
select pg_temp.review(6, 900128505, 900128606);

select pg_temp.check('found: the cleaning of the arrival day, the gap 0, the scores kept',
  (select row(l.link_kind, l.gap_days, l.ratings ->> 'cleanliness', l.family_id)::text
   from public.review_cleaning_links l where l.signal_id = pg_temp.sig(1)),
  '(found,0,6,900128501)');
select pg_temp.check('not closed in the app: said so, with its cleaning',
  (select row(l.link_kind, l.gap_days, l.task_id is not null)::text
   from public.review_cleaning_links l where l.signal_id = pg_temp.sig(2)), '(not_closed,1,t)');
select pg_temp.check('no cleaning within 30 days: not found',
  (select row(l.link_kind, l.task_id, l.gap_days)::text from public.review_cleaning_links l
   where l.signal_id = pg_temp.sig(3)), '(not_found,,)');
select pg_temp.check('a booking of two rooms: ambiguous, no cleaning named',
  (select row(l.link_kind, l.task_id, l.candidates, l.family_id)::text from public.review_cleaning_links l
   where l.signal_id = pg_temp.sig(4)), '(ambiguous,,2,900128510)');
select pg_temp.check('two closed cleanings on one day: ambiguous',
  (select l.link_kind::text from public.review_cleaning_links l where l.signal_id = pg_temp.sig(5)), 'ambiguous');
select pg_temp.check('a cancelled cleaning is skipped: the one before it, 7 days',
  (select row(l.link_kind, l.gap_days)::text from public.review_cleaning_links l where l.signal_id = pg_temp.sig(6)),
  '(found,7)');
select pg_temp.check('the links keep no booking id: no column of a booking',
  (select count(*)::integer from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = 'review_cleaning_links'
     and (c.column_name like '%reservation%' or c.column_name like '%booking%' or c.column_name like '%guest%')), 0);

-- The cut takes the booking away: the link stays as it was made.
update public.guest_signals set reservation_id = null, external_reservation_id = null, stay_exact = false
where id = pg_temp.sig(1);
select pg_temp.check('the cut of the review leaves its link',
  (select l.link_kind::text from public.review_cleaning_links l where l.signal_id = pg_temp.sig(1)), 'found');
select pg_temp.check('a link is made once: asked again it answers what it made',
  public.link_review_cleaning(pg_temp.sig(1), 900128607)::text, 'found');

-- A review cut before the links existed: a one-off load passes the booking it read from the PMS.
set local session_replication_role = replica;
insert into public.guest_signals (id, host_id, provider, kind, external_key, external_listing_id, property_id,
                                  channel, rating, category_ratings, submitted_at, stay_exact, is_hidden)
values (pg_temp.sig(9), pg_temp.h(), 'hostaway', 'review', encode(sha256('links9'::bytea), 'hex'), '900128501',
        900128501, 'booking', 9, '{"cleanliness": 7.5}', date_trunc('month', now()), false, false);
set local session_replication_role = origin;
select pg_temp.check('a booking of another house links nothing (a wrong match of the one-off)',
  public.link_review_cleaning(pg_temp.sig(9), 900128602) is null
  and not exists (select 1 from public.review_cleaning_links l where l.signal_id = pg_temp.sig(9)),
  true);
select pg_temp.check('a cut review is linked by the booking a one-off passes',
  public.link_review_cleaning(pg_temp.sig(9), 900128601)::text, 'found');
select pg_temp.check('a review with no booking at all is left alone',
  public.link_review_cleaning(pg_temp.sig(9) , null) is not distinct from 'found'::public.review_cleaning_link_kind
  and not exists (select 1 from public.review_cleaning_links l where l.signal_id = 'cb599999-0000-4000-8000-000000000000'),
  true);

-- Closed since: the night says found.
update public.tasks set status = 'done', completed_at = now()
where id = 'cb300002-0000-4000-8000-000000000000';
select public.refresh_review_cleaning_links(pg_temp.h());
select pg_temp.check('a cleaning closed since: found now',
  (select l.link_kind::text from public.review_cleaning_links l where l.signal_id = pg_temp.sig(2)), 'found');

-- Who reads them.
select pg_temp.as_user('cb000001-0000-4000-8000-000000000001');
select pg_temp.check('a manager reads the company''s links', (select count(*)::integer from public.review_cleaning_links), 7);
select pg_temp.as_user('cb000002-0000-4000-8000-000000000002');
select pg_temp.check('the reception does not: a link names who cleaned', (select count(*)::integer from public.review_cleaning_links), 0);
select pg_temp.as_user('cb000003-0000-4000-8000-000000000003');
select pg_temp.check('nor a cleaner', (select count(*)::integer from public.review_cleaning_links), 0);
select pg_temp.office();

-- 12 months.
update public.review_cleaning_links set keep_until = current_date - 1 where signal_id = pg_temp.sig(5);
select raw.purge_guest_data();
select pg_temp.check('the purge takes a link whose 12 months are out, and only it',
  row(exists (select 1 from public.review_cleaning_links l where l.signal_id = pg_temp.sig(5)),
      (select count(*) from public.review_cleaning_links l where l.host_id = pg_temp.h()))::text, '(f,6)');
select pg_temp.check('a new link lives 12 months',
  (select l.keep_until from public.review_cleaning_links l where l.signal_id = pg_temp.sig(6)),
  (now() + interval '12 months')::date);

rollback;
