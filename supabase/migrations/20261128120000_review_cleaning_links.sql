-- The cleaning before a reviewed stay (the owner's request of 2026-11-28, CORE, «Качество объектов»
-- stage 1, part В; docs/property-cases.md §5).
--
-- A review knows its booking only while it is fresh: once settled, its booking and exact days are cut
-- (cut_signal_stay_links). So the link to the cleaning before the guest's arrival is made at intake,
-- while the booking is there, and kept on its own: our cleaning's id, the review's aspect scores,
-- the days between the cleaning and the arrival, and how sure the link is. No booking id, nothing of
-- the guest, no text. It lives 12 months (raw.purge_guest_data) and only the office's managers and
-- admins read it; no screen and no sum by person reads it in this stage.
--
-- The cleaning before an arrival: the last cleaning that was not cancelled on the same place (the
-- room a booking took, else its listing) dated on or before the arrival day, at most 30 days before.
-- A booking of several rooms, or two closed cleanings of the place on that day, is ambiguous; a
-- cleaning not closed in the app is said so.
--
-- Additive only: a table, an enum, three functions, a trigger, and raw.purge_guest_data() written
-- again from its body in 20261111100000 with one more step.

set local lock_timeout = '3s';

create type public.review_cleaning_link_kind as enum ('found', 'not_found', 'ambiguous', 'not_closed');

create table public.review_cleaning_links (
  signal_id   uuid primary key references public.guest_signals (id) on delete cascade,
  host_id     uuid not null references public.hosts (id) on delete restrict,
  -- The house of the stay, as «Качество объектов» counts it (signal_place_family).
  family_id   bigint references public.properties (id) on delete restrict,
  task_id     uuid references public.tasks (id) on delete set null,
  link_kind   public.review_cleaning_link_kind not null,
  -- Days from the cleaning's day to the arrival; null when no single cleaning was found.
  gap_days    integer check (gap_days is null or gap_days between 0 and 30),
  -- How many cleanings could have been it (rooms of the booking, two on a day).
  candidates  smallint not null default 0 check (candidates >= 0),
  channel     public.signal_channel not null,
  -- The review's aspect scores as the channel gave them (guest_signals.category_ratings): numbers.
  ratings     jsonb not null default '{}'::jsonb check (jsonb_typeof(ratings) = 'object'),
  -- The area of «Качество объектов» the link speaks for: a cleaning answers for cleanliness.
  area        text not null default 'cleanliness'
              check (area in ('cleanliness', 'tech', 'checkin', 'comfort')),
  linked_at   timestamptz not null default now(),
  keep_until  date not null,
  -- One cleaning found: its gap is known (its id goes if the cleaning is ever deleted). None or
  -- several: neither.
  constraint review_cleaning_links_single_has_gap
    check (case when link_kind in ('found', 'not_closed') then gap_days is not null
                else task_id is null and gap_days is null end)
);

comment on table public.review_cleaning_links is
  'The cleaning before a reviewed stay, made at intake while the booking is known: our cleaning, the '
  'aspect scores, the gap in days, how sure. No booking id, no guest data, no text. 12 months '
  '(raw.purge_guest_data). Managers and admins only (20261128120000).';
comment on column public.review_cleaning_links.task_id is
  'The cleaning before the arrival; null when none, several, or deleted since. A found link whose '
  'cleaning was deleted keeps its kind and loses the id.';

create index review_cleaning_links_task_idx on public.review_cleaning_links (task_id)
  where task_id is not null;
create index review_cleaning_links_family_idx on public.review_cleaning_links (host_id, family_id);
create index review_cleaning_links_keep_idx on public.review_cleaning_links (keep_until);

alter table public.review_cleaning_links enable row level security;
revoke all on public.review_cleaning_links from public, anon, authenticated;
grant select on public.review_cleaning_links to authenticated;

-- Stricter than «Качество объектов» itself: a link names a cleaning, and so the person who cleaned.
create policy "managers and admins read the company's review links"
  on public.review_cleaning_links for select
  to authenticated
  using ((select public.is_full_manager()) and host_id = (select public.current_host_id()));

/** A review's aspect score is bad: 3 stars and less at Airbnb (0–10 here), 2 of 4 and less at Booking. */
create or replace function public.review_score_is_bad(p_channel public.signal_channel, p_score numeric)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_score is not null
     and p_score <= case p_channel when 'airbnb' then 6 when 'booking' then 5 else 5 end
$$;

comment on function public.review_score_is_bad(public.signal_channel, numeric) is
  'An aspect score of «плохо»: Airbnb 3★ and less (2–10 scale), Booking 5 and less (2.5–10), others 5 '
  'and less (20261128120000).';

/**
 * Links one review to the cleaning before its stay and returns the kind of link, or null when the
 * review has no booking to go by. Made once: a review already linked keeps its link. The booking is
 * the review's own, or the one a one-off load read again from the PMS (p_reservation_id); it is
 * read here and stored nowhere.
 */
create or replace function public.link_review_cleaning(p_signal_id uuid, p_reservation_id bigint default null)
returns public.review_cleaning_link_kind
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_signal     public.guest_signals;
  v_booking    public.reservations;
  v_places     bigint[];
  v_found      integer := 0;
  v_task       public.tasks;
  v_same_day   integer := 0;
  v_kind       public.review_cleaning_link_kind;
  v_existing   public.review_cleaning_link_kind;
begin
  select * into v_signal from public.guest_signals g where g.id = p_signal_id and g.kind = 'review';
  if not found then
    return null;
  end if;
  select l.link_kind into v_existing from public.review_cleaning_links l where l.signal_id = p_signal_id;
  if found then
    return v_existing;
  end if;
  select * into v_booking from public.reservations r
  where r.id = coalesce(p_reservation_id, v_signal.reservation_id) and r.host_id = v_signal.host_id;
  if not found then
    return null;
  end if;
  -- A booking named by the one-off must be of the review's house: a wrong match links nothing.
  if v_signal.property_id is not null
     and public.signal_place_family(v_booking.property_id)
         is distinct from public.signal_place_family(v_signal.property_id) then
    return null;
  end if;

  -- The places the stay took: its rooms, else its listing.
  select coalesce(array_agg(u.property_id order by u.property_id), array[v_booking.property_id])
  into v_places
  from public.reservation_units u where u.reservation_id = v_booking.id;

  -- On each place, the last cleaning not cancelled on or before the arrival, within 30 days.
  select count(*) into v_found
  from unnest(v_places) p(place)
  where exists (select 1 from public.tasks t
                where t.property_id = p.place and t.type = 'cleaning' and t.status <> 'cancelled'
                  and t.scheduled_date between v_booking.arrival_date - 30 and v_booking.arrival_date);

  if v_found = 1 then
    select t.* into v_task
    from unnest(v_places) p(place)
    join public.tasks t on t.property_id = p.place
    where t.type = 'cleaning' and t.status <> 'cancelled'
      and t.scheduled_date between v_booking.arrival_date - 30 and v_booking.arrival_date
    order by t.scheduled_date desc, t.created_at desc
    limit 1;
    select count(*) into v_same_day
    from public.tasks t
    where t.property_id = v_task.property_id and t.type = 'cleaning' and t.status = 'done'
      and t.scheduled_date = v_task.scheduled_date;
  end if;

  v_kind := case
              when v_found = 0 then 'not_found'
              when v_found > 1 or v_same_day > 1 then 'ambiguous'
              when v_task.status = 'done' then 'found'
              else 'not_closed'
            end;

  insert into public.review_cleaning_links (signal_id, host_id, family_id, task_id, link_kind, gap_days,
                                            candidates, channel, ratings, keep_until)
  values (v_signal.id, v_signal.host_id, public.signal_place_family(v_booking.property_id),
          case when v_kind in ('found', 'not_closed') then v_task.id end,
          v_kind,
          case when v_kind in ('found', 'not_closed') then v_booking.arrival_date - v_task.scheduled_date end,
          greatest(v_found, v_same_day),
          v_signal.channel,
          coalesce(v_signal.category_ratings, '{}'::jsonb),
          (now() + interval '12 months')::date)
  on conflict (signal_id) do nothing;
  return v_kind;
end;
$$;

comment on function public.link_review_cleaning(uuid, bigint) is
  'Links a review to the cleaning before its stay once, from its booking (or one read again from the '
  'PMS by a one-off load); stores no booking id (20261128120000).';

/**
 * At intake a review holds its booking: link it then. A failure here never stops the load of reviews:
 * it is said in the log and the review stays unlinked.
 */
create or replace function public.guest_signals_link_cleaning()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform public.link_review_cleaning(new.id);
  exception when others then
    raise warning 'review % not linked to a cleaning: %', new.id, sqlerrm;
  end;
  return null;
end;
$$;

create trigger guest_signals_link_cleaning
  after insert or update of reservation_id on public.guest_signals
  for each row
  when (new.kind = 'review' and new.reservation_id is not null)
  execute function public.guest_signals_link_cleaning();

/** A link whose cleaning was closed in the app since: found now. Returns how many changed. */
create or replace function public.refresh_review_cleaning_links(p_host uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed integer;
begin
  update public.review_cleaning_links l
  set link_kind = 'found'
  from public.tasks t
  where l.host_id = p_host and l.link_kind = 'not_closed' and t.id = l.task_id and t.status = 'done';
  get diagnostics v_changed = row_count;
  return v_changed;
end;
$$;

revoke all on function public.review_score_is_bad(public.signal_channel, numeric) from public, anon;
revoke all on function public.link_review_cleaning(uuid, bigint) from public, anon, authenticated, service_role;
revoke all on function public.guest_signals_link_cleaning() from public, anon, authenticated, service_role;
revoke all on function public.refresh_review_cleaning_links(uuid) from public, anon, authenticated, service_role;

-- ---------- retention: the links go 12 months after they were made ----------

/**
 * Daily retention of a guest's data (job purge-guest-data). Returns what it did.
 *
 * A booking's departure is its normalised row's; a raw booking with no row (its
 * listing was unknown to us) is dated by its own departureDate, compared as ISO
 * text, so a malformed date in a payload cannot stop the purge on a cast.
 *
 * 20261128120000: the links of reviews to cleanings go when their 12 months are out.
 */
create or replace function raw.purge_guest_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- One term for all three: a stay's data lives 90 days past its departure.
  c_keep_days constant integer := 90;
  v_cutoff_day     date        := current_date - c_keep_days;
  v_cutoff_at      timestamptz := now() - make_interval(days => c_keep_days);
  v_raw_deleted    integer;
  v_names_cleared  integer;
  v_events_deleted integer;
  v_links_deleted  integer;
begin
  with gone as (
    delete from raw.hostaway_reservations h
    where h.synced_at < v_cutoff_at
       or exists (select 1 from public.reservations r
                  where r.id = h.id and r.departure_date < v_cutoff_day)
       or (not exists (select 1 from public.reservations r where r.id = h.id)
           and h.data ->> 'departureDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
           and h.data ->> 'departureDate' < to_char(v_cutoff_day, 'YYYY-MM-DD'))
    returning 1
  )
  select count(*) into v_raw_deleted from gone;

  -- A service booking keeps its name: it is the office's label, and the rule
  -- that makes it a block reads that name.
  with cleared as (
    update public.reservations r
    set guest_name = null
    where r.departure_date < v_cutoff_day
      and r.guest_name is not null
      and not public.is_service_booking(r.guest_name)
    returning 1
  )
  select count(*) into v_names_cleared from cleared;

  with gone as (
    delete from raw.webhook_events e
    where e.status = 'failed'
      and e.received_at < v_cutoff_at
    returning 1
  )
  select count(*) into v_events_deleted from gone;

  -- A review's link to the cleaning before its stay lives 12 months (20261128120000).
  with gone as (
    delete from public.review_cleaning_links l
    where l.keep_until < current_date
    returning 1
  )
  select count(*) into v_links_deleted from gone;

  return jsonb_build_object(
    'departed_before', v_cutoff_day,
    'raw_reservations_deleted', v_raw_deleted,
    'guest_names_cleared', v_names_cleared,
    'failed_events_deleted', v_events_deleted,
    'review_cleaning_links_deleted', v_links_deleted
  );
end;
$$;

comment on function raw.purge_guest_data() is
  'Daily guest data retention (job purge-guest-data): raw bookings, reservations.guest_name '
  'and failed webhook events go 90 days after the stay; a service booking keeps its "#" name; '
  'review-to-cleaning links go after 12 months (20261128120000).';

revoke all on function raw.purge_guest_data() from public, anon, authenticated;
