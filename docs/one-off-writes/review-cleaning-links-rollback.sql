-- Rollback of 20261128120000_review_cleaning_links (docs/rollout/property-cases-1128.md). A WRITE to
-- the cloud: only on the owner's word, never in 03:00–04:40 UTC, and AFTER the rollback of
-- 20261128130000 (docs/one-off-writes/property-cases-rollback.sql) — the night of the cases calls
-- refresh_review_cleaning_links. Last:
-- `npx supabase migration repair --status reverted 20261128120000 --linked`.
--
--   npx supabase db query --linked -f docs/one-off-writes/review-cleaning-links-rollback.sql
--
-- What it does: raw.purge_guest_data() gets back its body of 20261111100000 (copied verbatim, the
-- one before the links), then the trigger on guest_signals, the four functions, the table and its
-- enum go. The links go with the table: they hold no text, and nothing else points at them.
--
-- One statement (the CLI's db query takes one): a do block with the body as dynamic SQL.
do $rollback$
begin
  perform set_config('lock_timeout', '3s', true);

  if to_regclass('public.review_cleaning_links') is null then
    raise exception 'Migration 20261128120000 is not in this database: nothing to roll back';
  end if;
  if to_regclass('public.property_cases') is not null then
    raise exception 'Roll back 20261128130000 first (docs/one-off-writes/property-cases-rollback.sql)';
  end if;

  execute $fn$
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

  return jsonb_build_object(
    'departed_before', v_cutoff_day,
    'raw_reservations_deleted', v_raw_deleted,
    'guest_names_cleared', v_names_cleared,
    'failed_events_deleted', v_events_deleted
  );
end;
$$;
  $fn$;
  comment on function raw.purge_guest_data() is
  'Daily guest data retention (job purge-guest-data): raw bookings, reservations.guest_name '
  'and failed webhook events go 90 days after the stay; a service booking keeps its "#" name.';
  revoke all on function raw.purge_guest_data() from public, anon, authenticated;

  drop trigger if exists guest_signals_link_cleaning on public.guest_signals;
  drop function if exists public.guest_signals_link_cleaning();
  drop function if exists public.refresh_review_cleaning_links(uuid);
  drop function if exists public.link_review_cleaning(uuid, bigint);
  drop function if exists public.review_score_is_bad(public.signal_channel, numeric);
  drop table if exists public.review_cleaning_links;
  drop type if exists public.review_cleaning_link_kind;
end;
$rollback$;
