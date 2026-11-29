-- Cases of «Качество объектов» (the owner's request of 2026-11-28, CORE, stage 1, part А;
-- docs/property-cases.md).
--
-- A case is a house (a listing and its rooms, as «Качество объектов» counts a place) and a theme —
-- or, for a catalogue category bound to no theme, the category. Under it gather what was said about
-- it (guests' reviews and messages, the staff's tasks and comments) and what was done (tasks,
-- repairs, plan steps). It lives through states the night and the events move:
--
--   new ──(work with somebody on it)──▶ in_work ──(all work closed, some done)──▶ [fixed] ─▶ watching
--   watching ──(days and stays passed, no new signal)──▶ resolved
--   watching / resolved within 90 days ──(a new signal of the theme)──▶ returned (returns + 1)
--   returned behaves as new; any open case ──(the office)──▶ accepted (reason, by whom, review day)
--                                                         └─▶ dismissed (reason, by whom)
--
-- «Fixed» is a moment, not a state: the case goes to watching at once, its period doubled when the
-- fix has no proof (no photo of the work, or the office closed it with nobody named) and doubled
-- again, one stay more, after a return. Every number lives in property_case_rules().
--
-- Nothing runs until the company has a start day (hosts.property_cases_since), which the one-off
-- load of the existing tasks and labels sets (docs/one-off-writes/property-cases-backfill.sql). The
-- night job and the triggers are no-ops before it. A trigger never stops the write that fired it: a
-- failure is said in the log and the night puts the case right.
--
-- The journal of a case holds codes, numbers, ids, the author and the time — never words. The
-- office's comment on a case lives only in property_cases.office_note.
--
-- Additive only: a column, four enums, three tables, functions, triggers and one cron job.

set local lock_timeout = '3s';

alter table public.hosts add column property_cases_since date;
comment on column public.hosts.property_cases_since is
  'The day the cases of «Качество объектов» started for the company: set by the one-off load of the '
  'existing tasks and labels; null — the cases are off (20261128130000).';

create type public.property_case_state as enum
  ('new', 'in_work', 'watching', 'resolved', 'returned', 'accepted', 'dismissed');
create type public.property_case_area as enum ('cleanliness', 'tech', 'checkin', 'comfort');
create type public.property_case_event_kind as enum
  ('opened', 'signal', 'returned', 'work_linked', 'work_unlinked', 'work_assigned', 'work_cancelled',
   'fixed', 'watch_started', 'stay_passed', 'watch_extended', 'resolved', 'accepted', 'dismissed',
   'reopened', 'state_set');
-- Why the office decided: accepted for the first four, dismissed for the next four, a state set by
-- hand for the last.
create type public.property_case_reason as enum
  ('outside_control', 'planned_later', 'property_feature', 'settled_with_guest',
   'false_signal', 'not_this_property', 'duplicate', 'not_quality',
   'automation_wrong');

create table public.property_cases (
  id                 uuid primary key default gen_random_uuid(),
  host_id            uuid not null references public.hosts (id) on delete restrict,
  family_id          bigint not null references public.properties (id) on delete restrict,
  theme              text references public.issue_themes (code) on delete restrict,
  category_id        uuid references public.problem_categories (id) on delete restrict,
  area               public.property_case_area not null,
  state              public.property_case_state not null default 'new',
  -- The case new signals of its key join; one per house and key.
  is_current         boolean not null default true,
  severity           public.problem_priority not null default 'normal',
  critical           boolean not null default false,
  seasonal           boolean not null default false,
  opened_at          timestamptz not null,
  opened_by_rule     text not null
                     check (opened_by_rule in ('task', 'chat', 'review', 'repeat', 'area', 'clean_scores')),
  first_signal_on    date not null,
  first_action_at    timestamptz,
  fixed_at           timestamptz,
  fix_evidence       text check (fix_evidence in ('confirmed', 'no_photo', 'office_only')),
  watch_until        date,
  watch_days         integer check (watch_days > 0),
  watch_stays_needed integer check (watch_stays_needed >= 0),
  watch_stays_seen   integer not null default 0 check (watch_stays_seen >= 0),
  watch_extended     boolean not null default false,
  resolved_at        timestamptz,
  resolved_note      text check (resolved_note in ('ok', 'few_stays', 'manual')),
  returns            integer not null default 0 check (returns >= 0),
  last_returned_at   timestamptz,
  -- Who answers for the case: not used in stage 1, always null.
  owner_id           uuid references public.profiles (id) on delete set null,
  decision           text check (decision in ('accepted', 'dismissed')),
  decision_reason    public.property_case_reason,
  decided_by         uuid references public.profiles (id) on delete set null,
  decided_at         timestamptz,
  review_on          date,
  office_note        text check (office_note is null or char_length(office_note) <= 2000),
  backfill           boolean not null default false,
  -- The moment the case's rules have run to: the night and the events never move it back.
  evaluated_at       timestamptz not null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint property_cases_one_key check (num_nonnulls(theme, category_id) = 1),
  constraint property_cases_decided check ((state in ('accepted', 'dismissed')) = (decision is not null)
                                           and (decision is null or decision = state::text)),
  constraint property_cases_watching_has_plan
    check (state <> 'watching' or (fixed_at is not null and watch_until is not null)),
  constraint property_cases_resolved_has_day check ((state = 'resolved') = (resolved_at is not null)),
  constraint property_cases_dismissed_not_current check (state <> 'dismissed' or not is_current)
);

comment on table public.property_cases is
  'A case of «Качество объектов»: a house and a theme (or a catalogue category bound to no theme), '
  'its signals and work, and its state (20261128130000, docs/property-cases.md).';

create unique index property_cases_current_key
  on public.property_cases (host_id, family_id, (coalesce(theme, category_id::text)))
  where is_current;
create index property_cases_family_idx on public.property_cases (host_id, family_id);
create index property_cases_open_idx on public.property_cases (host_id, state)
  where state not in ('resolved', 'dismissed');

create table public.property_case_events (
  id          bigint generated always as identity primary key,
  case_id     uuid not null references public.property_cases (id) on delete cascade,
  host_id     uuid not null references public.hosts (id) on delete restrict,
  kind        public.property_case_event_kind not null,
  -- When it happened (a task's own time for one read later); recorded_at — when it was written.
  at          timestamptz not null,
  recorded_at timestamptz not null default now(),
  actor_id    uuid references public.profiles (id) on delete set null,
  backfill    boolean not null default false,
  params      jsonb not null default '{}'::jsonb check (jsonb_typeof(params) = 'object')
);

comment on table public.property_case_events is
  'The journal of a case: codes, numbers, ids, author and time; never words. Written only by the '
  'case functions, never changed (20261128130000).';

create index property_case_events_case_idx on public.property_case_events (case_id, at, id);

create table public.property_case_links (
  id             bigint generated always as identity primary key,
  case_id        uuid not null references public.property_cases (id) on delete cascade,
  host_id        uuid not null references public.hosts (id) on delete restrict,
  problem_id     uuid references public.problems (id) on delete cascade,
  plan_step_id   uuid references public.resolution_plan_steps (id) on delete cascade,
  signal_id      uuid references public.guest_signals (id) on delete cascade,
  task_step_id   uuid references public.task_steps (id) on delete cascade,
  -- A guest's chat message is kept only as its label (origin 'message', never rebuilt by the night).
  issue_fact_id  uuid references public.issue_facts (id) on delete cascade,
  -- What it is: a task, a guest's review or message, a cleaner's comment, a bad aspect score, a step.
  unit_kind      text not null check (unit_kind in ('task', 'review', 'message', 'comment', 'score', 'step')),
  is_signal      boolean not null,
  is_work        boolean not null,
  caused_return  boolean not null default false,
  -- The day it speaks of.
  signal_on      date,
  link_source    text not null check (link_source in ('auto', 'manual')),
  -- A link the office took away: the night never links it again.
  excluded       boolean not null default false,
  linked_by      uuid references public.profiles (id) on delete set null,
  linked_at      timestamptz not null default now(),
  constraint property_case_links_one_target
    check (num_nonnulls(problem_id, plan_step_id, signal_id, task_step_id, issue_fact_id) = 1),
  constraint property_case_links_excluded_by_hand check (not excluded or link_source = 'manual')
);

comment on table public.property_case_links is
  'What a case holds: tasks, plan steps, guests'' signals, cleaners'' comments. A link the office made '
  'or took away (manual) is never changed by the night (20261128130000).';

create unique index property_case_links_problem on public.property_case_links (case_id, problem_id)
  where problem_id is not null;
create unique index property_case_links_problem_once on public.property_case_links (problem_id)
  where problem_id is not null and not excluded;
create unique index property_case_links_step on public.property_case_links (case_id, plan_step_id)
  where plan_step_id is not null;
create unique index property_case_links_signal on public.property_case_links (case_id, signal_id)
  where signal_id is not null;
create unique index property_case_links_task_step on public.property_case_links (case_id, task_step_id)
  where task_step_id is not null;
create unique index property_case_links_fact on public.property_case_links (case_id, issue_fact_id)
  where issue_fact_id is not null;
create index property_case_links_case_idx on public.property_case_links (case_id);
create index property_case_links_signal_idx on public.property_case_links (signal_id)
  where signal_id is not null;
-- The deletes that cascade here (a task, a plan step, a step of a cleaning, a fact, a person) find
-- their rows by these, not by a scan of every link.
create index property_case_links_problem_idx on public.property_case_links (problem_id)
  where problem_id is not null;
create index property_case_links_plan_step_idx on public.property_case_links (plan_step_id)
  where plan_step_id is not null;
create index property_case_links_task_step_idx on public.property_case_links (task_step_id)
  where task_step_id is not null;
create index property_case_links_fact_idx on public.property_case_links (issue_fact_id)
  where issue_fact_id is not null;
create index property_case_links_linked_by_idx on public.property_case_links (linked_by)
  where linked_by is not null;
create index property_case_events_actor_idx on public.property_case_events (actor_id)
  where actor_id is not null;
create index property_cases_decided_by_idx on public.property_cases (decided_by)
  where decided_by is not null;

alter table public.property_cases enable row level security;
alter table public.property_case_events enable row level security;
alter table public.property_case_links enable row level security;
revoke all on public.property_cases, public.property_case_events, public.property_case_links
  from public, anon, authenticated;
grant select on public.property_cases, public.property_case_events, public.property_case_links
  to authenticated;

create policy "the office reads the company's cases"
  on public.property_cases for select to authenticated
  using ((select public.is_manager()) and host_id = (select public.current_host_id()));
create policy "the office reads the company's case journals"
  on public.property_case_events for select to authenticated
  using ((select public.is_manager()) and host_id = (select public.current_host_id()));
create policy "the office reads the company's case links"
  on public.property_case_links for select to authenticated
  using ((select public.is_manager()) and host_id = (select public.current_host_id()));

-- ===================================================================================== the rules

/**
 * Every number of the cases in one place (docs/property-cases.md §3): the watch periods by area,
 * the doubling, the longest watch, the return window, the hours a case may wait, the broad themes.
 */
create or replace function public.property_case_rules()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    -- A signal within this many days after «Решён» brings the case back; later, it opens a new one.
    'return_window_days', 90,
    -- The load of what exists reads this many days back; older without open work is history.
    'history_days', 90,
    -- A case opens on the second ordinary signal of its theme within this many days.
    'repeat_window_days', 90,
    'repeat_signals', 2,
    -- Two «плохо» cleanliness scores within this many days open «чистота» without any label.
    'clean_scores_window_days', 30,
    'clean_scores', 2,
    -- [days, stays] of a watch by area; tech_critical for a critical category's work.
    'watch', jsonb_build_object(
      'tech_critical', jsonb_build_array(7, 2),
      'tech', jsonb_build_array(14, 3),
      'cleanliness', jsonb_build_array(21, 3),
      'checkin', jsonb_build_array(14, 3),
      'comfort', jsonb_build_array(30, 3)),
    'seasonal_min_days', 21,
    -- No proof of the fix doubles the days; a return doubles them and asks one stay more.
    'unconfirmed_factor', 2,
    'return_factor', 2,
    'return_extra_stays', 1,
    -- Too few stays: a watch waits up to this many days after the fix, then is «Решён · мало данных».
    'max_watch_days', 60,
    -- Hours a case may wait: new or returned with nobody on it, and work with no movement.
    'stuck_new_hours', jsonb_build_object('critical', 1, 'high', 4, 'normal', 24, 'low', 72),
    'stuck_work_hours', jsonb_build_object('critical', 12, 'high', 48, 'normal', 96, 'low', 168),
    -- A staff task of these themes returns a case only for the same room or the same category.
    'broad_themes', jsonb_build_array('electric_light', 'furniture', 'plumbing'),
    -- Outside our reach (the location, the price, the street): never a case.
    'outside_themes', jsonb_build_array('location', 'value', 'noise_outside', 'other'),
    -- One labelled review opens a case at once only if it is urgent, «плохо» in the theme's area, and
    -- of these groups: what can be broken, dirty or locked. Else it waits for a second signal (the
    -- load of 28.11: «urgent or плохо» opened 258 cases of 437 keys, most on one review of many labels).
    'strong_review_groups', jsonb_build_array('engineering', 'tech', 'safety', 'cleanliness', 'access'),
    -- One guest conversation opens a case at once if urgent and of these groups. A conversation is one
    -- signal however many messages it has (the load of 28.11: counted by message, one chat about the
    -- Wi-Fi made a «repeat»).
    'strong_message_groups', jsonb_build_array('engineering', 'tech', 'safety', 'comfort'),
    -- Questions more than breakages (the chat study of 28.11: work followed 19 %): never at once.
    'message_info_themes', jsonb_build_array('wifi', 'tv', 'checkin_access'),
    -- A chat followed within this many days by a review of the theme is most likely the same guest:
    -- one signal, not a repeat (the load of 28.11: 35 of 76 repeats were a chat and a review).
    'same_stay_days', 14,
    -- The window of «Качество объектов» areas that opens a case on one signal.
    'area_window', '3m',
    -- The bookings that count as stays.
    'stay_statuses', jsonb_build_array('new', 'modified')
  )
$$;

comment on function public.property_case_rules() is
  'Every number of the cases of «Качество объектов» (20261128130000, docs/property-cases.md §3).';

/** The area of a theme: cleanliness, tech (engineering, appliances, safety), check-in and contact, comfort. */
create or replace function public.property_case_area(p_theme text)
returns public.property_case_area
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select case
              when t.code = 'linen_towels' or t.theme_group = 'cleanliness' then 'cleanliness'
              when t.theme_group in ('engineering', 'tech', 'safety') then 'tech'
              when t.theme_group in ('access', 'service') then 'checkin'
              else 'comfort'
            end::public.property_case_area
     from public.issue_themes t where t.code = p_theme),
    -- A catalogue category bound to no theme (cosmetic defects, scratches, paint, decor, bins).
    'comfort'::public.property_case_area)
$$;

/** The aspect scores of reviews that speak for an area. */
create or replace function public.property_case_area_aspects(p_area public.property_case_area)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_area
           when 'cleanliness' then array['cleanliness']
           when 'tech' then array['facilities']
           when 'checkin' then array['checkin', 'communication', 'staff']
           else array['comfort', 'accuracy']
         end
$$;

/** The watch of a fix: its days and the stays it waits for. */
create or replace function public.property_case_watch_plan(
  p_area        public.property_case_area,
  p_critical    boolean,
  p_seasonal    boolean,
  p_unconfirmed boolean,
  p_returned    boolean
)
returns table (days integer, stays integer)
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_rules jsonb := public.property_case_rules();
  v_base  jsonb := v_rules -> 'watch' -> (case when p_area = 'tech' and p_critical then 'tech_critical'
                                               else p_area::text end);
begin
  days := (v_base ->> 0)::integer;
  stays := (v_base ->> 1)::integer;
  if p_seasonal then
    days := greatest(days, (v_rules ->> 'seasonal_min_days')::integer);
  end if;
  if p_unconfirmed then
    days := days * (v_rules ->> 'unconfirmed_factor')::integer;
  end if;
  if p_returned then
    days := days * (v_rules ->> 'return_factor')::integer;
    stays := stays + (v_rules ->> 'return_extra_stays')::integer;
  end if;
  days := least(days, (v_rules ->> 'max_watch_days')::integer);
  return next;
end;
$$;

/**
 * The key of a task's case: its theme (the hand, else its category's, else what the night or a guest's
 * finding or the dictionary says), or its category when the category is bound to no theme. None for a
 * category of «Не относится к качеству», for the theme «other» and for a task with no theme at all.
 */
create or replace function public.property_case_problem_key(p_problem_id uuid)
returns table (theme text, category_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select k.theme, k.category_id
  from (
    select case
             when t.source = 'manual' then t.theme
             when c.id is not null and (c.not_quality or c.theme is null) then null
             when c.theme is not null then c.theme
             else coalesce(t.theme, public.issue_theme_of_finding(f.kind, f.subject),
                           public.issue_theme_of_text(p.title || ' ' || coalesce(p.description, '')))
           end as theme,
           case
             when t.source is distinct from 'manual' and c.id is not null and not c.not_quality
                  and c.theme is null then c.id
           end as category_id
    from public.problems p
    left join public.problem_themes t on t.problem_id = p.id
    left join public.problem_categories c on c.id = p.category_id
    left join lateral (select x.kind, x.subject from public.signal_findings x
                       where x.problem_id = p.id order by x.created_at limit 1) f on true
    where p.id = p_problem_id
  ) k
  where (k.theme is not null
         and not (public.property_case_rules() -> 'outside_themes') ? k.theme)
     or k.category_id is not null
$$;

-- ===================================================================================== the units

/**
 * What a key of a house holds from p_from on: tasks (signals and work), guests' labelled reviews and
 * messages, cleaners' comments, and «плохо» aspect scores of linked reviews. Each with the moment it
 * is known by (at), the day it speaks of, and — for a return — the moment or the stay day after which
 * it happened (null: unknown, never a return).
 */
create or replace function public.property_case_units(
  p_host     uuid,
  p_family   bigint,
  p_theme    text,
  p_category uuid,
  p_from     date
)
returns table (
  unit_kind     text,
  problem_id    uuid,
  signal_id     uuid,
  task_step_id  uuid,
  issue_fact_id uuid,
  at            timestamptz,
  day           date,
  after_at      timestamptz,
  after_day     date,
  strong        boolean,
  is_signal     boolean,
  opens         boolean,
  room_id       bigint,
  category_id   uuid,
  severity      public.problem_priority,
  critical      boolean,
  source        text
)
language sql
stable
security definer
set search_path = ''
as $$
  -- Tasks of the key: any but cancelled, from p_from on, and the open ones whatever their age.
  select 'task', pr.id, null::uuid, null::uuid, null::uuid,
         pr.created_at, (pr.created_at at time zone 'Europe/Prague')::date,
         pr.created_at, null::date,
         true, pr.source = 'staff', true,
         case when pp.parent_id is not null then pr.property_id end, pr.category_id,
         pr.priority, pr.critical, pr.source::text
  from public.problems pr
  join public.properties pp on pp.id = pr.property_id
  cross join lateral public.property_case_problem_key(pr.id) k
  where pr.host_id = p_host
    and coalesce(pp.parent_id, pp.id) = p_family
    and k.theme is not distinct from p_theme
    and k.category_id is not distinct from p_category
    and pr.status <> 'cancelled'
    and ((pr.created_at at time zone 'Europe/Prague')::date >= p_from
         or (pr.status in ('open', 'assigned', 'in_progress') and pr.archived_at is null))

  union all

  -- Guests' labelled reviews of the theme (one unit per review). A return needs the stay's day: exact
  -- while the review is fresh, else the day of the cleaning before the stay and the gap.
  select distinct on (f.signal_id)
         'review', null::uuid, f.signal_id, null::uuid, null::uuid,
         g.submitted_at, coalesce(f.week, f.month),
         null::timestamptz,
         case when g.stay_exact then g.arrival_date
              else (select tk.scheduled_date + l.gap_days
                    from public.review_cleaning_links l
                    join public.tasks tk on tk.id = l.task_id
                    where l.signal_id = g.id and tk.status <> 'cancelled') end,
         f.severity = 'high'
           and (public.property_case_rules() -> 'strong_review_groups') ? it.theme_group
           and exists (select 1 from jsonb_each_text(g.category_ratings) s(aspect, score)
                       where s.aspect = any (public.property_case_area_aspects(public.property_case_area(p_theme)))
                         and public.review_score_is_bad(
                               g.channel, case when s.score ~ '^[0-9.]+$' then s.score::numeric end)),
         true, true,
         null::bigint, null::uuid, f.severity, false, 'guest_review'
  from public.issue_facts f
  join public.guest_signals g on g.id = f.signal_id
  join public.issue_themes it on it.code = f.theme
  where p_theme is not null
    and f.host_id = p_host and f.property_id = p_family and f.theme = p_theme
    and f.layer = 'guest_review'
    and coalesce(f.week, f.month) >= p_from
    and not g.is_hidden

  union all

  -- Guests' labelled chat conversations of the theme: a message's label is all that is kept of it
  -- (origin 'message', no signal row), made minutes after the message — its time says «after the
  -- fix». One unit per conversation: its first labelled message, urgent if any of them was.
  (select distinct on (f.conversation_key)
         'message', null::uuid, null::uuid, null::uuid, f.id,
         f.created_at, coalesce(f.week, f.month),
         f.created_at, null::date,
         bool_or(f.severity = 'high') over (partition by f.conversation_key)
           and (public.property_case_rules() -> 'strong_message_groups') ? it.theme_group
           and not (public.property_case_rules() -> 'message_info_themes') ? f.theme,
         true, true,
         null::bigint, null::uuid, f.severity, false, 'guest_message'
  from public.issue_facts f
  join public.issue_themes it on it.code = f.theme
  where p_theme is not null
    and f.host_id = p_host and f.property_id = p_family and f.theme = p_theme
    and f.layer = 'guest_message'
    and coalesce(f.week, f.month) >= p_from
  order by f.conversation_key, f.created_at, f.id)

  union all

  -- Cleaners' comments of the theme.
  select distinct on (f.task_step_id)
         'comment', null::uuid, null::uuid, f.task_step_id, null::uuid,
         coalesce(s.completed_at, f.created_at), coalesce(f.week, f.month),
         s.completed_at, null::date,
         false, true, true,
         null::bigint, null::uuid, f.severity, false, 'comment'
  from public.issue_facts f
  left join public.task_steps s on s.id = f.task_step_id
  where p_theme is not null
    and f.host_id = p_host and f.property_id = p_family and f.theme = p_theme
    and f.task_step_id is not null
    and coalesce(f.week, f.month) >= p_from

  union all

  -- «Плохо» in the area's aspects of a review linked to the cleaning before its stay. It opens only
  -- «чистота», and only for a review no cleanliness label speaks for; elsewhere it can only return.
  select 'score', null::uuid, l.signal_id, null::uuid, null::uuid,
         g.submitted_at, date_trunc('week', tk.scheduled_date + l.gap_days)::date,
         null::timestamptz, tk.scheduled_date + l.gap_days,
         false, true,
         p_theme = 'cleanliness'
           and not exists (select 1 from public.issue_facts x
                           join public.issue_themes xt on xt.code = x.theme
                           where x.signal_id = l.signal_id
                             and (xt.theme_group = 'cleanliness' or x.theme = 'linen_towels')),
         null::bigint, null::uuid, 'normal'::public.problem_priority, false, 'score'
  from public.review_cleaning_links l
  join public.tasks tk on tk.id = l.task_id
  join public.guest_signals g on g.id = l.signal_id
  where p_theme is not null
    and l.host_id = p_host and l.family_id = p_family
    and l.link_kind in ('found', 'not_closed')
    and tk.status <> 'cancelled'
    and tk.scheduled_date + l.gap_days >= p_from
    and not g.is_hidden
    and exists (select 1 from jsonb_each_text(l.ratings) s(aspect, score)
                where s.aspect = any (public.property_case_area_aspects(public.property_case_area(p_theme)))
                  and public.review_score_is_bad(
                        l.channel, case when s.score ~ '^[0-9.]+$' then s.score::numeric end))
$$;

-- ===================================================================================== the work

/** The day of a moment, as the company reads it. */
create or replace function public.property_case_day(p_at timestamptz)
returns date
language sql
immutable
set search_path = ''
as $$
  select (p_at at time zone 'Europe/Prague')::date
$$;

/**
 * The work of a case as it stood at a moment: is any open, has any somebody on it, and the last work
 * done (not cancelled) after p_since, with the proof of that fix.
 */
create or replace function public.property_case_work(p_case_id uuid, p_at timestamptz, p_since timestamptz)
returns table (
  open_any       boolean,
  open_assigned  boolean,
  done_at        timestamptz,
  done_problem   uuid,
  done_step      uuid,
  evidence       text,
  photos         integer,
  closed_how     text,
  last_movement  timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_open_any      boolean;
  v_open_assigned boolean;
  v_nobody_named  boolean;
begin
  with linked as (
    select pr.*,
           -- When somebody was first on it: the journal, else the task itself.
           coalesce((select min(e.created_at) from public.problem_events e
                     where e.problem_id = pr.id
                       and e.kind in ('assigned', 'reassigned', 'accepted', 'started')),
                    case when pr.status in ('assigned', 'in_progress', 'resolved') then pr.created_at end)
             as assigned_at
    from public.property_case_links l
    join public.problems pr on pr.id = l.problem_id
    where l.case_id = p_case_id and not l.excluded and pr.created_at <= p_at
  ),
  states as (
    select x.*,
           case
             when x.status = 'resolved' and x.resolved_at <= p_at then 'done'
             when x.status = 'cancelled' and coalesce(x.cancelled_at, x.updated_at) <= p_at then 'cancelled'
             when x.archived_at is not null and x.archived_at <= p_at then 'archived'
             else 'open'
           end as at_state
    from linked x
  ),
  steps as (
    select s.*, st.closed_at, st.state as step_state
    from public.property_case_links l
    join public.resolution_plan_steps s on s.id = l.plan_step_id
    cross join lateral (select y.state, y.closed_at from public.resolution_step_states(s.plan_id) y
                        where y.step_id = s.id) st
    where l.case_id = p_case_id and not l.excluded and s.launched_at <= p_at
  )
  select
    exists (select 1 from states where at_state = 'open')
      or exists (select 1 from steps where closed_at is null or closed_at > p_at),
    exists (select 1 from states where at_state = 'open' and assigned_at <= p_at)
      or exists (select 1 from steps
                 where (closed_at is null or closed_at > p_at)
                   and assignee_id is not null and (kind = 'inspection' or due_on is not null))
  into v_open_any, v_open_assigned;

  open_any := v_open_any;
  open_assigned := v_open_assigned;

  -- The last work done after p_since: a task resolved, or a step closed.
  select d.at, d.problem_id, d.step_id
  into done_at, done_problem, done_step
  from (
    select pr.resolved_at as at, pr.id as problem_id, null::uuid as step_id
    from public.property_case_links l
    join public.problems pr on pr.id = l.problem_id
    where l.case_id = p_case_id and not l.excluded
      and pr.status = 'resolved' and pr.resolved_at <= p_at and pr.resolved_at > p_since
    union all
    select st.closed_at, null::uuid, s.id
    from public.property_case_links l
    join public.resolution_plan_steps s on s.id = l.plan_step_id
    cross join lateral (select y.state, y.closed_at, y.work_status from public.resolution_step_states(s.plan_id) y
                        where y.step_id = s.id) st
    where l.case_id = p_case_id and not l.excluded
      and st.state = 'closed' and st.closed_at <= p_at and st.closed_at > p_since
      and coalesce(st.work_status, '') not in ('cancelled', 'rejected', 'expired', 'archived')
  ) d
  order by d.at desc
  limit 1;

  if done_problem is not null then
    select pr.closed_how,
           (select count(*)::integer from public.tasks t
            join public.task_media m on m.task_id = t.id
            where t.problem_id = pr.id and t.status = 'done' and m.kind = 'photo' and m.deleted_at is null),
           pr.completed_by is null
    into closed_how, photos, v_nobody_named
    from public.problems pr where pr.id = done_problem;
    -- No proof: the office closed it and said nobody else did it, or closed it naming nobody.
    evidence := case
                  when closed_how = 'manager_self' or (closed_how = 'manager' and v_nobody_named) then 'office_only'
                  when photos = 0 then 'no_photo'
                  else 'confirmed'
                end;
  elsif done_step is not null then
    select count(*)::integer into photos
    from public.tasks t join public.task_media m on m.task_id = t.id
    where t.id = done_step and t.status = 'done' and m.kind = 'photo' and m.deleted_at is null;
    evidence := case
                  when (select s.kind from public.resolution_plan_steps s where s.id = done_step) = 'inspection'
                       and photos > 0 then 'confirmed'
                  when (select s.kind from public.resolution_plan_steps s where s.id = done_step) = 'inspection'
                    then 'no_photo'
                  else 'office_only'
                end;
  end if;

  -- The last movement of the work: its journal, its repairs' journals, a link made.
  select greatest(
           (select max(e.created_at) from public.problem_events e
            join public.property_case_links l on l.problem_id = e.problem_id
            where l.case_id = p_case_id and not l.excluded and e.created_at <= p_at),
           (select max(te.at) from public.task_events te
            join public.tasks t on t.id = te.task_id
            join public.property_case_links l on l.problem_id = t.problem_id
            where l.case_id = p_case_id and not l.excluded and te.at <= p_at),
           (select max(l.linked_at) from public.property_case_links l
            where l.case_id = p_case_id and l.is_work and l.linked_at <= p_at))
  into last_movement;
  return next;
end;
$$;

/** The stays of a house that arrived on or after a day and have left by another, by departure. */
create or replace function public.property_case_stays(p_host uuid, p_family bigint, p_from date, p_to date)
returns table (departure date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.departure_date
  from public.reservations r
  join public.properties p on p.id = r.property_id
  where r.host_id = p_host
    and coalesce(p.parent_id, p.id) = p_family
    and not r.is_block
    and r.status in (select jsonb_array_elements_text(public.property_case_rules() -> 'stay_statuses'))
    and r.arrival_date >= p_from
    and r.departure_date <= p_to
  order by r.departure_date, r.id
$$;

create or replace function public.property_case_event(
  p_case_id  uuid,
  p_kind     public.property_case_event_kind,
  p_at       timestamptz,
  p_actor    uuid,
  p_backfill boolean,
  p_params   jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.property_case_events (case_id, host_id, kind, at, actor_id, backfill, params)
  select c.id, c.host_id, p_kind, p_at, p_actor, p_backfill, coalesce(p_params, '{}'::jsonb)
  from public.property_cases c where c.id = p_case_id
$$;

-- ===================================================================================== the states

/**
 * Moves a case to the state its work and its watch say at a moment (never back before the moment it
 * has already run to). Returns the state. A decided case (accepted, dismissed) is left as it is.
 */
create or replace function public.property_case_refresh(p_case_id uuid, p_at timestamptz default now(),
                                                         p_backfill boolean default false)
returns public.property_case_state
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_case     public.property_cases;
  v_at       timestamptz;
  v_day      date;
  v_rules    jsonb := public.property_case_rules();
  v_work     record;
  v_plan     record;
  v_round    timestamptz;
  v_fix_day  date;
  v_seen     integer;
  v_nth      date;
  v_resolved timestamptz;
begin
  select * into v_case from public.property_cases c where c.id = p_case_id for update;
  if not found then
    return null;
  end if;
  v_at := greatest(p_at, v_case.evaluated_at);
  v_day := public.property_case_day(v_at);

  if v_case.state in ('accepted', 'dismissed') then
    update public.property_cases set evaluated_at = v_at where id = v_case.id;
    return v_case.state;
  end if;

  -- The round of work began when the case opened or last came back.
  v_round := coalesce(v_case.last_returned_at, v_case.opened_at);
  select * into v_work from public.property_case_work(v_case.id, v_at, v_round);

  if v_case.state in ('new', 'returned') then
    if v_work.open_assigned then
      update public.property_cases
      set state = 'in_work', first_action_at = coalesce(first_action_at, v_at)
      where id = v_case.id;
      perform public.property_case_event(v_case.id, 'work_assigned', v_at, null, p_backfill);
      v_case.state := 'in_work';
    elsif not v_work.open_any and v_work.done_at is not null then
      v_case.state := 'in_work';  -- fixed below, as from work
    end if;
  end if;

  if v_case.state = 'in_work' and not v_work.open_any then
    if v_work.done_at is not null then
      -- Fixed: the watch starts at once.
      select * into v_plan from public.property_case_watch_plan(
        v_case.area, v_case.critical, v_case.seasonal, v_work.evidence <> 'confirmed', v_case.returns > 0);
      v_fix_day := public.property_case_day(v_work.done_at);
      update public.property_cases
      set state = 'watching',
          first_action_at = coalesce(first_action_at, v_work.done_at),
          fixed_at = v_work.done_at,
          fix_evidence = v_work.evidence,
          watch_days = v_plan.days,
          watch_until = v_fix_day + v_plan.days,
          watch_stays_needed = v_plan.stays,
          watch_stays_seen = 0,
          watch_extended = false
      where id = v_case.id;
      perform public.property_case_event(v_case.id, 'fixed', v_work.done_at, null, p_backfill,
        jsonb_strip_nulls(jsonb_build_object('problem_id', v_work.done_problem, 'step_id', v_work.done_step,
          'evidence', v_work.evidence, 'photos', v_work.photos, 'closed_how', v_work.closed_how)));
      perform public.property_case_event(v_case.id, 'watch_started', v_work.done_at, null, p_backfill,
        jsonb_build_object('days', v_plan.days, 'stays', v_plan.stays, 'until', v_fix_day + v_plan.days,
                           'doubled', v_work.evidence <> 'confirmed', 'after_return', v_case.returns > 0));
      select * into v_case from public.property_cases c where c.id = p_case_id;
    else
      -- Every piece of work was cancelled or taken away: back to waiting for somebody.
      update public.property_cases
      set state = case when returns > 0 then 'returned' else 'new' end::public.property_case_state
      where id = v_case.id;
      perform public.property_case_event(v_case.id, 'work_cancelled', v_at, null, p_backfill);
      v_case.state := case when v_case.returns > 0 then 'returned' else 'new' end;
    end if;
  end if;

  if v_case.state = 'watching' then
    if v_work.open_any and v_work.open_assigned then
      -- New work on a watched case (a step launched, a task linked by hand): back in work.
      update public.property_cases set state = 'in_work' where id = v_case.id;
      perform public.property_case_event(v_case.id, 'work_assigned', v_at, null, p_backfill);
    else
      v_fix_day := public.property_case_day(v_case.fixed_at);
      select count(*)::integer into v_seen
      from public.property_case_stays(v_case.host_id, v_case.family_id, v_fix_day, v_day);
      if v_seen > v_case.watch_stays_seen then
        update public.property_cases set watch_stays_seen = v_seen where id = v_case.id;
        perform public.property_case_event(v_case.id, 'stay_passed', v_at, null, p_backfill,
          jsonb_build_object('seen', v_seen, 'needed', v_case.watch_stays_needed));
      end if;
      if v_day >= v_case.watch_until and v_seen >= v_case.watch_stays_needed then
        select s.departure into v_nth
        from public.property_case_stays(v_case.host_id, v_case.family_id, v_fix_day, v_day) s
        offset greatest(v_case.watch_stays_needed - 1, 0) limit 1;
        v_resolved := least(v_at, (greatest(v_case.watch_until, coalesce(v_nth, v_case.watch_until))::timestamp
                                   at time zone 'Europe/Prague'));
        update public.property_cases
        set state = 'resolved', resolved_at = v_resolved, resolved_note = 'ok'
        where id = v_case.id;
        perform public.property_case_event(v_case.id, 'resolved', v_resolved, null, p_backfill,
          jsonb_build_object('note', 'ok', 'seen', v_seen, 'returns', v_case.returns));
      -- Too few stays: resolved 60 days after the fix, or at the end of a watch the office extended
      -- by hand beyond that.
      elsif v_day >= greatest(v_fix_day + (v_rules ->> 'max_watch_days')::integer, v_case.watch_until) then
        v_resolved := least(v_at, (greatest(v_fix_day + (v_rules ->> 'max_watch_days')::integer,
                                            v_case.watch_until)::timestamp at time zone 'Europe/Prague'));
        update public.property_cases
        set state = 'resolved', resolved_at = v_resolved, resolved_note = 'few_stays'
        where id = v_case.id;
        perform public.property_case_event(v_case.id, 'resolved', v_resolved, null, p_backfill,
          jsonb_build_object('note', 'few_stays', 'seen', v_seen, 'needed', v_case.watch_stays_needed,
                             'returns', v_case.returns));
      elsif v_day >= v_case.watch_until and not v_case.watch_extended then
        update public.property_cases set watch_extended = true where id = v_case.id;
        perform public.property_case_event(v_case.id, 'watch_extended', v_at, null, p_backfill,
          jsonb_build_object('seen', v_seen, 'needed', v_case.watch_stays_needed, 'by', 'stays'));
      end if;
    end if;
    select * into v_case from public.property_cases c where c.id = p_case_id;
  end if;

  -- 90 days after «Решён» the case is history: a new signal opens a new one.
  if v_case.state = 'resolved' and v_case.is_current
     and v_day > public.property_case_day(v_case.resolved_at) + (v_rules ->> 'return_window_days')::integer then
    update public.property_cases set is_current = false where id = v_case.id;
  end if;

  update public.property_cases set evaluated_at = v_at, updated_at = now() where id = v_case.id;
  return (select c.state from public.property_cases c where c.id = p_case_id);
end;
$$;

/** Is a new task of a broad theme the same thing again: the same room, or the same category? */
create or replace function public.property_case_same_item(p_case_id uuid, p_room bigint, p_category uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.property_case_links l
    join public.problems pr on pr.id = l.problem_id
    left join public.properties pp on pp.id = pr.property_id
    where l.case_id = p_case_id and not l.excluded
      and ((p_room is not null and pp.parent_id is not null and pr.property_id = p_room)
           or (p_category is not null and pr.category_id = p_category))
  )
$$;

/** Updates a case's level from what it holds: the highest priority, critical if any task is. */
create or replace function public.property_case_level(p_case_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.property_cases c
  set severity = coalesce(x.severity, c.severity),
      critical = coalesce(x.critical, false) or c.critical
  from (
    select (array_agg(u.severity order by case u.severity when 'high' then 0 when 'normal' then 1 else 2 end))[1]
             as severity,
           bool_or(u.critical) as critical
    from (
      select pr.priority as severity, pr.critical or coalesce(cat.critical, false) as critical
      from public.property_case_links l
      join public.problems pr on pr.id = l.problem_id
      left join public.problem_categories cat on cat.id = pr.category_id
      where l.case_id = p_case_id and not l.excluded
      union all
      select f.severity, false
      from public.property_case_links l
      join public.issue_facts f on f.signal_id = l.signal_id or f.id = l.issue_fact_id
      join public.property_cases cc on cc.id = l.case_id and f.theme = cc.theme
      where l.case_id = p_case_id and (l.signal_id is not null or l.issue_fact_id is not null)
    ) u
  ) x
  where c.id = p_case_id
$$;

/**
 * Takes what a key of a house holds that no case of the key has taken yet, in the order it became
 * known: opens a case by the rules, adds signals and work, brings a watched or resolved case back on
 * a new signal, and moves it on. In a load of what exists (p_backfill) every step stands at the
 * moment of its unit; otherwise at now. Returns the current case of the key, or null.
 */
create or replace function public.property_case_take(
  p_host     uuid,
  p_family   bigint,
  p_theme    text,
  p_category uuid,
  p_backfill boolean default false,
  p_from     date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rules    jsonb := public.property_case_rules();
  v_from     date := coalesce(p_from, current_date - (public.property_case_rules() ->> 'history_days')::integer);
  v_case     public.property_cases;
  v_has_case boolean;
  u          record;
  v_t        timestamptz;
  v_pending  jsonb := '[]'::jsonb;
  v_window   integer := (public.property_case_rules() ->> 'repeat_window_days')::integer;
  v_count    integer;
  v_rule     text;
  v_area     public.property_case_area := public.property_case_area(p_theme);
  v_seasonal boolean := coalesce((select t.is_seasonal from public.issue_themes t where t.code = p_theme), false);
  v_return   boolean;
  v_fixed    timestamptz;
  v_broad    boolean := p_theme is not null and (public.property_case_rules() -> 'broad_themes') ? p_theme;
  v_member   boolean;
  p          jsonb;
  v_first    date;
  v_new      uuid;
begin
  if p_family is null or (p_theme is null and p_category is null)
     or (p_theme is not null and (v_rules -> 'outside_themes') ? p_theme) then
    return null;
  end if;

  select * into v_case from public.property_cases c
  where c.host_id = p_host and c.family_id = p_family
    and coalesce(c.theme, c.category_id::text) = coalesce(p_theme, p_category::text)
    and c.is_current
  for update;
  v_has_case := found;

  v_member := p_theme is not null and exists (
    select 1 from public.quality_area_members m
    where m.host_id = p_host and m.property_id = p_family and m.theme = p_theme
      and m.window_code = v_rules ->> 'area_window');

  for u in
    select x.*
    from public.property_case_units(p_host, p_family, p_theme, p_category, v_from) x
    where not exists (
            select 1 from public.property_case_links l
            join public.property_cases c on c.id = l.case_id
            where (x.problem_id is not null and l.problem_id = x.problem_id)
               or (x.signal_id is not null and l.signal_id = x.signal_id
                   and c.family_id = p_family
                   and coalesce(c.theme, c.category_id::text) = coalesce(p_theme, p_category::text))
               or (x.task_step_id is not null and l.task_step_id = x.task_step_id
                   and c.family_id = p_family
                   and coalesce(c.theme, c.category_id::text) = coalesce(p_theme, p_category::text))
               -- A conversation already held by a case of the key is held whole.
               or (x.issue_fact_id is not null and l.issue_fact_id is not null
                   and c.family_id = p_family
                   and coalesce(c.theme, c.category_id::text) = coalesce(p_theme, p_category::text)
                   and exists (select 1 from public.issue_facts a, public.issue_facts b
                               where a.id = x.issue_fact_id and b.id = l.issue_fact_id
                                 and a.conversation_key = b.conversation_key)))
    order by x.at, x.unit_kind, coalesce(x.problem_id, x.signal_id, x.task_step_id, x.issue_fact_id)
  loop
    v_t := case when p_backfill then least(u.at, now()) else now() end;

    if v_has_case then
      perform public.property_case_refresh(v_case.id, v_t, p_backfill);
      select * into v_case from public.property_cases c where c.id = v_case.id;
      if not v_case.is_current then
        v_has_case := false;
      end if;
    end if;

    if v_has_case and v_case.state = 'dismissed' then
      v_has_case := false;
    end if;

    if v_has_case then
      -- A return: a new signal after the fix, on a watched case or within 90 days of «Решён». A case
      -- the office marked resolved by hand with no fix counts from that moment.
      v_fixed := coalesce(v_case.fixed_at, v_case.resolved_at);
      v_return := v_case.state in ('watching', 'resolved') and v_fixed is not null
        and case u.unit_kind
              when 'task' then u.source <> 'plan' and u.after_at > v_fixed
              when 'comment' then not v_broad and u.after_at > v_fixed
              else coalesce(u.after_day >= public.property_case_day(v_fixed)
                            or u.after_at > v_fixed, false)
            end;

      if v_return and u.unit_kind = 'task' and u.source = 'staff' and v_broad
         and not public.property_case_same_item(v_case.id, u.room_id, u.category_id) then
        -- Another of the same kind (another lamp): a new case of the theme; the watched one goes on.
        update public.property_cases set is_current = false where id = v_case.id;
        v_has_case := false;
        v_return := false;
      end if;
    end if;

    if v_has_case then
      -- A score unit only ever brings a case back (or joins «чистота» as a signal).
      if u.unit_kind = 'score' and not v_return and not u.opens then
        continue;
      end if;
      insert into public.property_case_links (case_id, host_id, problem_id, signal_id, task_step_id, issue_fact_id,
                                              unit_kind, is_signal, is_work, caused_return, signal_on, link_source,
                                              linked_at)
      values (v_case.id, p_host, u.problem_id, u.signal_id, u.task_step_id, u.issue_fact_id,
              u.unit_kind, u.is_signal, u.unit_kind = 'task', v_return, u.day, 'auto', v_t)
      on conflict do nothing;
      if v_return then
        update public.property_cases
        set state = 'returned', returns = returns + 1, last_returned_at = v_t,
            watch_until = null, watch_days = null, watch_stays_needed = null, watch_stays_seen = 0,
            watch_extended = false, resolved_at = null, resolved_note = null
        where id = v_case.id;
        perform public.property_case_event(v_case.id, 'returned', v_t, null, p_backfill,
          jsonb_strip_nulls(jsonb_build_object('unit', u.unit_kind, 'problem_id', u.problem_id,
                                               'signal_id', u.signal_id, 'task_step_id', u.task_step_id,
                                               'issue_fact_id', u.issue_fact_id, 'returns', v_case.returns + 1)));
      else
        perform public.property_case_event(v_case.id,
          case when u.is_signal then 'signal' else 'work_linked' end::public.property_case_event_kind,
          v_t, null, p_backfill,
          jsonb_strip_nulls(jsonb_build_object('unit', u.unit_kind, 'problem_id', u.problem_id,
                                               'signal_id', u.signal_id, 'task_step_id', u.task_step_id,
                                               'issue_fact_id', u.issue_fact_id, 'day', u.day)));
      end if;
      perform public.property_case_refresh(v_case.id, v_t, p_backfill);
      select * into v_case from public.property_cases c where c.id = v_case.id;
      continue;
    end if;

    -- No case of the key: does this unit, with what waits, open one?
    if not u.opens then
      continue;
    end if;
    v_pending := v_pending || jsonb_build_array(to_jsonb(u));
    -- Signals of the window; a chat a review of the theme followed soon after is that guest's one.
    select count(*) into v_count
    from jsonb_array_elements(v_pending) e
    where (e ->> 'day')::date >= u.day - v_window
      and not (e ->> 'unit_kind' = 'message' and exists (
            select 1 from jsonb_array_elements(v_pending) r
            where r ->> 'unit_kind' = 'review'
              and (r ->> 'day')::date between (e ->> 'day')::date
                                          and (e ->> 'day')::date + (v_rules ->> 'same_stay_days')::integer));
    v_rule := case
                when u.unit_kind = 'task' and u.strong then 'task'
                when u.unit_kind = 'message' and u.strong then 'chat'
                when u.unit_kind = 'review' and u.strong then 'review'
                when u.unit_kind = 'score' and v_count >= (v_rules ->> 'clean_scores')::integer
                     and (select count(*) from jsonb_array_elements(v_pending) e
                          where e ->> 'unit_kind' = 'score'
                            and (e ->> 'day')::date >= u.day - (v_rules ->> 'clean_scores_window_days')::integer)
                         >= (v_rules ->> 'clean_scores')::integer then 'clean_scores'
                when u.unit_kind <> 'score' and v_count >= (v_rules ->> 'repeat_signals')::integer then 'repeat'
                when u.unit_kind <> 'score' and v_member then 'area'
              end;
    if v_rule is null then
      continue;
    end if;

    select min((e ->> 'day')::date) into v_first
    from jsonb_array_elements(v_pending) e
    where (e ->> 'day')::date >= u.day - v_window;

    insert into public.property_cases (host_id, family_id, theme, category_id, area, seasonal, severity, critical,
                                       opened_at, opened_by_rule, first_signal_on, backfill, evaluated_at)
    values (p_host, p_family, p_theme, p_category, v_area, v_seasonal, coalesce(u.severity, 'normal'),
            coalesce(u.critical, false), v_t, v_rule, coalesce(v_first, u.day), p_backfill, v_t)
    returning * into v_case;
    v_has_case := true;
    perform public.property_case_event(v_case.id, 'opened', v_t, null, p_backfill,
      jsonb_build_object('rule', v_rule));

    for p in
      select e.value from jsonb_array_elements(v_pending) e
      where (e.value ->> 'day')::date >= u.day - v_window
    loop
      insert into public.property_case_links (case_id, host_id, problem_id, signal_id, task_step_id, issue_fact_id,
                                              unit_kind, is_signal, is_work, signal_on, link_source, linked_at)
      values (v_case.id, p_host, (p ->> 'problem_id')::uuid, (p ->> 'signal_id')::uuid,
              (p ->> 'task_step_id')::uuid, (p ->> 'issue_fact_id')::uuid, p ->> 'unit_kind',
              (p ->> 'is_signal')::boolean, p ->> 'unit_kind' = 'task', (p ->> 'day')::date, 'auto', v_t)
      on conflict do nothing;
      perform public.property_case_event(v_case.id,
        case when (p ->> 'is_signal')::boolean then 'signal' else 'work_linked' end::public.property_case_event_kind,
        case when p_backfill then least((p ->> 'at')::timestamptz, v_t) else v_t end, null, p_backfill,
        jsonb_strip_nulls(jsonb_build_object('unit', p ->> 'unit_kind', 'problem_id', p ->> 'problem_id',
                                             'signal_id', p ->> 'signal_id', 'task_step_id', p ->> 'task_step_id',
                                             'issue_fact_id', p ->> 'issue_fact_id', 'day', p ->> 'day')));
    end loop;
    v_pending := '[]'::jsonb;
    perform public.property_case_refresh(v_case.id, v_t, p_backfill);
    select * into v_case from public.property_cases c where c.id = v_case.id;
  end loop;

  if not v_has_case then
    return null;
  end if;

  -- Plan steps of the theme (a repair step is its task, linked as one): inspections, purchases, decisions.
  if p_theme is not null then
    for p in
      select to_jsonb(s)
      from public.resolution_plan_steps s
      join public.resolution_plans pl on pl.id = s.plan_id
      join public.properties pp on pp.id = pl.property_id
      where pl.host_id = p_host and pl.status = 'launched' and s.launched_at is not null
        and coalesce(pp.parent_id, pp.id) = p_family and s.theme = p_theme and s.kind <> 'repair'
        and not exists (select 1 from public.property_case_links l where l.plan_step_id = s.id)
    loop
      insert into public.property_case_links (case_id, host_id, plan_step_id, unit_kind, is_signal, is_work,
                                              signal_on, link_source, linked_at)
      values (v_case.id, p_host, (p ->> 'id')::uuid, 'step', false, true,
              public.property_case_day((p ->> 'launched_at')::timestamptz), 'auto',
              case when p_backfill then least((p ->> 'launched_at')::timestamptz, now()) else now() end)
      on conflict do nothing;
      perform public.property_case_event(v_case.id, 'work_linked',
        case when p_backfill then least((p ->> 'launched_at')::timestamptz, now()) else now() end,
        null, p_backfill, jsonb_build_object('unit', 'step', 'plan_step_id', p ->> 'id'));
    end loop;
  end if;

  perform public.property_case_level(v_case.id);
  perform public.property_case_refresh(v_case.id, now(), p_backfill);
  select * into v_case from public.property_cases c where c.id = v_case.id;
  return case when v_case.is_current then v_case.id end;
end;
$$;

/**
 * The night (and the one-off load): every key of every house with something to take, then every
 * current case moved on, then the review links refreshed. A no-op while the company has no start day,
 * unless it is the load itself.
 */
create or replace function public.property_cases_sweep(p_host uuid default null, p_backfill boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host   uuid := coalesce(p_host, public.default_host_id());
  v_since  date := (select h.property_cases_since from public.hosts h where h.id = v_host);
  v_from   date := current_date - (public.property_case_rules() ->> 'history_days')::integer;
  k        record;
  v_keys   integer := 0;
  v_cases  integer := 0;
  v_failed integer := 0;
  v_links  integer;
begin
  if v_since is null and not p_backfill then
    return jsonb_build_object('dormant', true);
  end if;

  for k in
    select distinct x.family, x.theme, x.category_id
    from (
      select coalesce(pp.parent_id, pp.id) as family, pk.theme, pk.category_id
      from public.problems pr
      join public.properties pp on pp.id = pr.property_id
      cross join lateral public.property_case_problem_key(pr.id) pk
      where pr.host_id = v_host and pr.status <> 'cancelled'
        and (public.property_case_day(pr.created_at) >= v_from
             or (pr.status in ('open', 'assigned', 'in_progress') and pr.archived_at is null))
      union
      select f.property_id, f.theme, null::uuid
      from public.issue_facts f
      where f.host_id = v_host and coalesce(f.week, f.month) >= v_from and f.theme <> 'other'
        and ((f.layer = 'guest_review' and f.signal_id is not null) or f.layer = 'guest_message'
             or f.task_step_id is not null)
      union
      select l.family_id, 'cleanliness', null::uuid
      from public.review_cleaning_links l
      where l.host_id = v_host and l.family_id is not null and l.link_kind in ('found', 'not_closed')
      union
      select c.family_id, c.theme, c.category_id
      from public.property_cases c
      where c.host_id = v_host and c.is_current
      union
      select coalesce(pp.parent_id, pp.id), s.theme, null::uuid
      from public.resolution_plan_steps s
      join public.resolution_plans pl on pl.id = s.plan_id
      join public.properties pp on pp.id = pl.property_id
      where pl.host_id = v_host and pl.status = 'launched' and s.launched_at is not null
    ) x
    where x.family is not null
    order by 1, 2, 3
  loop
    v_keys := v_keys + 1;
    -- One key's error loses that key for the night, not the night: the next night takes it again.
    begin
      if public.property_case_take(v_host, k.family, k.theme, k.category_id, p_backfill, v_from) is not null then
        v_cases := v_cases + 1;
      end if;
    exception when others then
      v_failed := v_failed + 1;
      raise warning 'cases of place % theme % not taken: %', k.family, coalesce(k.theme, k.category_id::text), sqlerrm;
    end;
  end loop;

  -- Scores join a case of any theme of the area as a return: take them for every current case.
  for k in
    select c.id from public.property_cases c
    where c.host_id = v_host and c.state not in ('dismissed')
      and (c.is_current or c.state in ('watching'))
  loop
    begin
      perform public.property_case_refresh(k.id, now(), p_backfill);
    exception when others then
      v_failed := v_failed + 1;
      raise warning 'case % not refreshed: %', k.id, sqlerrm;
    end;
  end loop;

  v_links := public.refresh_review_cleaning_links(v_host);
  return jsonb_build_object('keys', v_keys, 'current_cases', v_cases, 'links_closed_since', v_links,
                            'backfill', p_backfill, 'failed', v_failed);
end;
$$;

/**
 * The one-off start of the cases (docs/one-off-writes/property-cases-backfill.sql): sets the company's
 * start day and loads what exists — tasks with a theme and labelled signals of the last 90 days, and
 * open work of any age — step by step as it happened, marked as loaded (backfill), without a push.
 * Refuses a company that has started already.
 */
create or replace function public.property_cases_start(p_host uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host  uuid := coalesce(p_host, public.default_host_id());
  v_sweep jsonb;
begin
  if (select h.property_cases_since from public.hosts h where h.id = v_host) is not null then
    raise exception 'The cases of company % have started already', v_host;
  end if;
  if exists (select 1 from public.property_cases c where c.host_id = v_host) then
    raise exception 'Company % holds cases already: roll them back first', v_host;
  end if;
  -- The start day is the company's day (Prague), like every day of the cases.
  update public.hosts set property_cases_since = public.property_case_day(now()) where id = v_host;
  v_sweep := public.property_cases_sweep(v_host, true);
  -- Counted after the load, in a statement of its own (one statement would not see its rows).
  return v_sweep || jsonb_build_object(
    'since', public.property_case_day(now()),
    'by_state', (select jsonb_object_agg(x.state, x.n) from (
                   select c.state, count(*) as n from public.property_cases c
                   where c.host_id = v_host group by c.state) x));
end;
$$;

comment on function public.property_cases_start(uuid) is
  'The one-off start of the cases: the start day and the load of what exists (20261128130000).';

comment on function public.property_cases_sweep(uuid, boolean) is
  'The night of the cases (job refresh-property-cases, 06:55 UTC, after refresh-property-quality) and '
  'the one-off load (p_backfill): a no-op while hosts.property_cases_since is null (20261128130000).';

-- ===================================================================================== the events

/** A task changed: its key's case takes it now; a case it left by a change of theme lets it go. */
create or replace function public.property_case_on_problem(p_problem_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_problem public.problems;
  v_family  bigint;
  v_key     record;
  v_link    record;
begin
  select * into v_problem from public.problems p where p.id = p_problem_id;
  if not found
     or (select h.property_cases_since from public.hosts h where h.id = v_problem.host_id) is null then
    return;
  end if;
  v_family := public.signal_place_family(v_problem.property_id);
  select k.theme, k.category_id into v_key from public.property_case_problem_key(p_problem_id) k;

  -- An automatic link to a case of another key (the task's theme or place changed) goes.
  for v_link in
    select l.id, l.case_id from public.property_case_links l
    join public.property_cases c on c.id = l.case_id
    where l.problem_id = p_problem_id and l.link_source = 'auto'
      and (c.family_id is distinct from v_family
           or coalesce(c.theme, c.category_id::text) is distinct from coalesce(v_key.theme, v_key.category_id::text))
  loop
    delete from public.property_case_links where id = v_link.id;
    perform public.property_case_event(v_link.case_id, 'work_unlinked', now(), null, false,
      jsonb_build_object('problem_id', p_problem_id, 'by', 'key'));
    perform public.property_case_refresh(v_link.case_id, now());
  end loop;

  if v_key.theme is not null or v_key.category_id is not null then
    perform public.property_case_take(v_problem.host_id, v_family, v_key.theme, v_key.category_id);
  end if;

  -- A case that holds it by hand moves on too.
  for v_link in
    select distinct l.case_id from public.property_case_links l
    where l.problem_id = p_problem_id and not l.excluded
  loop
    perform public.property_case_refresh(v_link.case_id, now());
  end loop;
end;
$$;

/** A plan step changed: the case of its theme takes it now. */
create or replace function public.property_case_on_step(p_step_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_step   record;
  v_link   record;
begin
  select s.theme, pl.host_id, coalesce(pp.parent_id, pp.id) as family
  into v_step
  from public.resolution_plan_steps s
  join public.resolution_plans pl on pl.id = s.plan_id
  join public.properties pp on pp.id = pl.property_id
  where s.id = p_step_id;
  if not found
     or (select h.property_cases_since from public.hosts h where h.id = v_step.host_id) is null then
    return;
  end if;
  perform public.property_case_take(v_step.host_id, v_step.family, v_step.theme, null);
  for v_link in select distinct l.case_id from public.property_case_links l where l.plan_step_id = p_step_id loop
    perform public.property_case_refresh(v_link.case_id, now());
  end loop;
end;
$$;

create or replace function public.property_cases_problem_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
-- A case locked by the night or the office: wait 2 s at most, then the night takes it (never block the write).
set lock_timeout = '2s'
as $$
declare
  v_problem uuid := case when tg_op = 'DELETE' then old.problem_id else new.problem_id end;
begin
  begin
    perform public.property_case_on_problem(v_problem);
  exception when others then
    raise warning 'case of task % not updated: %', v_problem, sqlerrm;
  end;
  return null;
end;
$$;

create or replace function public.property_cases_problems_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
-- A case locked by the night or the office: wait 2 s at most, then the night takes it (never block the write).
set lock_timeout = '2s'
as $$
begin
  begin
    perform public.property_case_on_problem(new.id);
  exception when others then
    raise warning 'case of task % not updated: %', new.id, sqlerrm;
  end;
  return null;
end;
$$;

create or replace function public.property_cases_tasks_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
-- A case locked by the night or the office: wait 2 s at most, then the night takes it (never block the write).
set lock_timeout = '2s'
as $$
begin
  begin
    if new.problem_id is not null then
      perform public.property_case_on_problem(new.problem_id);
    end if;
    if new.type = 'inspection' and exists (select 1 from public.resolution_plan_steps s where s.id = new.id) then
      perform public.property_case_on_step(new.id);
    end if;
  exception when others then
    raise warning 'case of work % not updated: %', new.id, sqlerrm;
  end;
  return null;
end;
$$;

create or replace function public.property_cases_steps_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
-- A case locked by the night or the office: wait 2 s at most, then the night takes it (never block the write).
set lock_timeout = '2s'
as $$
begin
  begin
    perform public.property_case_on_step(new.id);
  exception when others then
    raise warning 'case of plan step % not updated: %', new.id, sqlerrm;
  end;
  return null;
end;
$$;

create trigger problems_property_case
  after insert or update of status, archived_at, property_id, category_id, priority, critical, resolved_at
  on public.problems
  for each row execute function public.property_cases_problems_trigger();

create trigger problem_themes_property_case
  after insert or update or delete on public.problem_themes
  for each row execute function public.property_cases_problem_trigger();

create trigger tasks_property_case
  after update of status, assignee_id on public.tasks
  for each row
  when (new.problem_id is not null or new.type = 'inspection')
  execute function public.property_cases_tasks_trigger();

create trigger resolution_plan_steps_property_case
  after update of launched_at, decided_at, assignee_id, due_on on public.resolution_plan_steps
  for each row execute function public.property_cases_steps_trigger();

-- ===================================================================================== reading

/** Why a case waits too long now, or null: the hours of property_case_rules() by its level. */
create or replace function public.property_case_stuck(p_case_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_case  public.property_cases;
  v_rules jsonb := public.property_case_rules();
  v_level text;
  v_work  record;
  v_since timestamptz;
begin
  select * into v_case from public.property_cases c where c.id = p_case_id;
  if not found or v_case.state in ('resolved', 'dismissed') then
    return null;
  end if;
  v_level := case when v_case.critical then 'critical' else v_case.severity::text end;
  -- Accepted without a fix: it asks for an eye again on its review day, and only then.
  if v_case.state = 'accepted' then
    if v_case.review_on is not null and v_case.review_on <= public.property_case_day(now()) then
      return jsonb_build_object('reason', 'review_due', 'level', v_level, 'review_on', v_case.review_on);
    end if;
    return null;
  end if;

  if exists (select 1 from public.property_case_links l join public.problems pr on pr.id = l.problem_id
             where l.case_id = p_case_id and not l.excluded
               and pr.status in ('open', 'assigned', 'in_progress') and pr.archived_at is null
               and pr.due_on < public.property_case_day(now())) then
    return jsonb_build_object('reason', 'overdue', 'level', v_level);
  end if;
  if v_case.state in ('new', 'returned') then
    v_since := coalesce(v_case.last_returned_at, v_case.opened_at);
    if v_case.backfill then
      -- A case the load found waits from the moment it was loaded at the earliest: the office
      -- learns of it then (the first line of its journal was written by the load).
      v_since := greatest(v_since, (select min(e.recorded_at) from public.property_case_events e
                                    where e.case_id = p_case_id));
    end if;
    if now() - v_since > make_interval(hours => (v_rules -> 'stuck_new_hours' ->> v_level)::integer) then
      return jsonb_build_object('reason', 'no_action', 'level', v_level, 'since', v_since,
                                'hours', (v_rules -> 'stuck_new_hours' ->> v_level)::integer);
    end if;
  elsif v_case.state = 'in_work' then
    select * into v_work from public.property_case_work(p_case_id, now(), v_case.opened_at);
    v_since := greatest(v_work.last_movement, v_case.first_action_at, v_case.last_returned_at);
    if v_since is not null
       and now() - v_since > make_interval(hours => (v_rules -> 'stuck_work_hours' ->> v_level)::integer) then
      return jsonb_build_object('reason', 'no_movement', 'level', v_level, 'since', v_since,
                                'hours', (v_rules -> 'stuck_work_hours' ->> v_level)::integer);
    end if;
  elsif v_case.state = 'watching' and v_case.watch_extended then
    return jsonb_build_object('reason', 'long_watch', 'level', v_level);
  end if;
  if v_case.returns >= 2 then
    return jsonb_build_object('reason', 'returns', 'level', v_level, 'returns', v_case.returns);
  end if;
  return null;
end;
$$;

create or replace function public.property_case_guard()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce((select public.is_manager()), false) then
    raise exception 'Cases are for the office only'
      using errcode = 'insufficient_privilege', hint = 'serverErrors.managerOnly';
  end if;
  return public.current_host_id();
end;
$$;

/** A case as the list shows it. */
create or replace function public.property_case_row(p_case_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'family_id', c.family_id, 'theme', c.theme, 'category_id', c.category_id,
    'category_name', cat.name, 'category_name_i18n', cat.name_i18n,
    'area', c.area, 'state', c.state, 'is_current', c.is_current, 'severity', c.severity,
    'critical', c.critical, 'opened_at', c.opened_at, 'opened_by_rule', c.opened_by_rule,
    'first_signal_on', c.first_signal_on, 'first_action_at', c.first_action_at, 'fixed_at', c.fixed_at,
    'fix_evidence', c.fix_evidence, 'watch_until', c.watch_until, 'watch_days', c.watch_days,
    'watch_stays_needed', c.watch_stays_needed, 'watch_stays_seen', c.watch_stays_seen,
    'watch_extended', c.watch_extended, 'resolved_at', c.resolved_at, 'resolved_note', c.resolved_note,
    'returns', c.returns, 'last_returned_at', c.last_returned_at, 'decision_reason', c.decision_reason,
    'decided_at', c.decided_at, 'decided_by_name', dp.full_name, 'review_on', c.review_on,
    'office_note', c.office_note,
    'signals', (select count(*) from public.property_case_links l where l.case_id = c.id and l.is_signal and not l.excluded),
    'work', (select count(*) from public.property_case_links l where l.case_id = c.id and l.is_work and not l.excluded),
    'open_work', (select count(*) from public.property_case_links l join public.problems pr on pr.id = l.problem_id
                  where l.case_id = c.id and not l.excluded
                    and pr.status in ('open', 'assigned', 'in_progress') and pr.archived_at is null),
    'stuck', public.property_case_stuck(c.id),
    'backfill', c.backfill)
  from public.property_cases c
  left join public.problem_categories cat on cat.id = c.category_id
  left join public.profiles dp on dp.id = c.decided_by
  where c.id = p_case_id
$$;

/**
 * The cases of a place (a house) for «Качество объектов»: the current ones and those closed within a
 * year, the newest first; with the company's start day, so a theme with no case can say «История до
 * запуска». The office only.
 */
create or replace function public.property_cases_of_place(p_property_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_host uuid := public.property_case_guard();
begin
  return jsonb_build_object(
    'since', (select h.property_cases_since from public.hosts h where h.id = v_host),
    'cases', coalesce((
      select jsonb_agg(public.property_case_row(c.id)
                       order by c.is_current desc, c.opened_at desc, c.id)
      from public.property_cases c
      where c.host_id = v_host and c.family_id = p_property_id
        and (c.is_current or c.state not in ('resolved', 'dismissed')
             or coalesce(c.resolved_at, c.decided_at, c.updated_at) >= now() - interval '1 year')),
      '[]'::jsonb));
end;
$$;

/** One case with its journal and what it holds, for its page. The office only; null when not the company's. */
create or replace function public.property_case_detail(p_case_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_host uuid := public.property_case_guard();
  v_case public.property_cases;
  v_plan record;
begin
  select * into v_case from public.property_cases c where c.id = p_case_id and c.host_id = v_host;
  if not found then
    return null;
  end if;
  select * into v_plan from public.property_case_watch_plan(
    v_case.area, v_case.critical, v_case.seasonal, false, false);
  return public.property_case_row(v_case.id) || jsonb_build_object(
    'place_name', (select p.name from public.properties p where p.id = v_case.family_id),
    'base_watch', jsonb_build_object('days', v_plan.days, 'stays', v_plan.stays),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'kind', e.kind, 'at', e.at, 'actor_name', a.full_name, 'backfill', e.backfill,
               'params', e.params) order by e.at, e.id)
      from public.property_case_events e
      left join public.profiles a on a.id = e.actor_id
      where e.case_id = v_case.id), '[]'::jsonb),
    'links', coalesce((
      select jsonb_agg(x.j order by x.on_day, x.id)
      from (
        select l.id, coalesce(l.signal_on, public.property_case_day(l.linked_at)) as on_day,
               jsonb_build_object(
                 'id', l.id, 'unit', l.unit_kind, 'is_signal', l.is_signal, 'is_work', l.is_work,
                 'caused_return', l.caused_return, 'day', l.signal_on, 'source', l.link_source,
                 'excluded', l.excluded, 'linked_at', l.linked_at, 'linked_by_name', lb.full_name,
                 'problem', case when pr.id is not null then jsonb_build_object(
                   'id', pr.id, 'title', pr.title, 'status', pr.status, 'source', pr.source,
                   'created_at', pr.created_at, 'resolved_at', pr.resolved_at, 'closed_how', pr.closed_how,
                   'priority', pr.priority, 'critical', pr.critical, 'due_on', pr.due_on,
                   'archived', pr.archived_at is not null,
                   'reported_by_name', rp.full_name,
                   'done_by_name', (select dp.full_name from public.profiles dp where dp.id = coalesce(pr.completed_by,
                                     (select t.completed_by from public.tasks t where t.problem_id = pr.id
                                      and t.status = 'done' order by t.completed_at desc nulls last limit 1))),
                   'assignee_name', (select ap.full_name from public.tasks t join public.profiles ap on ap.id = t.assignee_id
                                     where t.problem_id = pr.id order by t.created_at desc limit 1),
                   'photos', (select count(*) from public.tasks t join public.task_media m on m.task_id = t.id
                              where t.problem_id = pr.id and t.status = 'done' and m.kind = 'photo'
                                and m.deleted_at is null)) end,
                 'signal', case
                   when g.id is not null then jsonb_build_object(
                     'kind', g.kind, 'channel', g.channel, 'rating', g.rating,
                     'aspects', (select jsonb_object_agg(s.aspect, s.score::numeric)
                                 from jsonb_each_text(g.category_ratings) s(aspect, score)
                                 where s.aspect = any (public.property_case_area_aspects(v_case.area))
                                   and s.score ~ '^[0-9.]+$'))
                   when mf.id is not null then jsonb_build_object(
                     'kind', 'message', 'channel', mf.channel, 'severity', mf.severity) end,
                 'step', case when st.id is not null then jsonb_build_object(
                   'id', st.id, 'kind', st.kind, 'title', st.title, 'plan_id', st.plan_id,
                   'launched_at', st.launched_at) end) as j
        from public.property_case_links l
        left join public.problems pr on pr.id = l.problem_id
        left join public.profiles rp on rp.id = pr.reported_by
        left join public.guest_signals g on g.id = l.signal_id
        left join public.issue_facts mf on mf.id = l.issue_fact_id
        left join public.resolution_plan_steps st on st.id = l.plan_step_id
        left join public.profiles lb on lb.id = l.linked_by
        where l.case_id = v_case.id
      ) x), '[]'::jsonb),
    -- Tasks of the house the office may link by hand: the open ones and those of 90 days.
    'linkable', coalesce((
      select jsonb_agg(jsonb_build_object('id', pr.id, 'title', pr.title, 'status', pr.status,
                                          'created_at', pr.created_at) order by pr.created_at desc)
      from public.problems pr
      join public.properties pp on pp.id = pr.property_id
      where pr.host_id = v_host and coalesce(pp.parent_id, pp.id) = v_case.family_id
        and pr.status <> 'cancelled'
        and (pr.status in ('open', 'assigned', 'in_progress') or pr.created_at >= now() - interval '90 days')
        and not exists (select 1 from public.property_case_links l
                        where l.problem_id = pr.id and l.case_id = v_case.id and not l.excluded)), '[]'::jsonb));
end;
$$;

-- ===================================================================================== the office

/**
 * The office decides on a case: accepts it without a fix (reason, review day), dismisses it (reason),
 * brings it back into work, extends its watch, sets it resolved where the rules erred, or writes its
 * comment. Every decision but the comment is a line of the journal, without words. Returns the case.
 */
create or replace function public.decide_property_case(
  p_case_id   uuid,
  p_action    text,
  p_reason    public.property_case_reason default null,
  p_review_on date default null,
  p_days      integer default null,
  p_note      text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host  uuid := public.property_case_guard();
  v_actor uuid := auth.uid();
  v_case  public.property_cases;
  v_rules jsonb := public.property_case_rules();
begin
  select * into v_case from public.property_cases c where c.id = p_case_id and c.host_id = v_host for update;
  if not found then
    raise exception 'Case % not found', p_case_id
      using errcode = 'no_data_found', hint = 'serverErrors.caseNotFound';
  end if;

  if p_action = 'accept' then
    if v_case.state in ('accepted', 'dismissed') then
      raise exception 'Case % is already decided', p_case_id using hint = 'serverErrors.caseDecided';
    end if;
    if p_reason is null or p_reason not in ('outside_control', 'planned_later', 'property_feature', 'settled_with_guest') then
      raise exception 'Accepting a case needs a reason of acceptance' using hint = 'serverErrors.caseReasonNeeded';
    end if;
    if p_review_on is not null and p_review_on <= current_date then
      raise exception 'The review day must be in the future' using hint = 'serverErrors.caseReviewDay';
    end if;
    -- A resolved case may be accepted or dismissed too: it is no longer «Решён».
    update public.property_cases
    set state = 'accepted', decision = 'accepted', decision_reason = p_reason, decided_by = v_actor,
        decided_at = now(), review_on = coalesce(p_review_on, current_date + 90),
        resolved_at = null, resolved_note = null, updated_at = now()
    where id = p_case_id;
    perform public.property_case_event(p_case_id, 'accepted', now(), v_actor, false,
      jsonb_build_object('reason', p_reason, 'from', v_case.state,
                         'review_on', coalesce(p_review_on, current_date + 90)));
  elsif p_action = 'dismiss' then
    if v_case.state in ('accepted', 'dismissed') then
      raise exception 'Case % is already decided', p_case_id using hint = 'serverErrors.caseDecided';
    end if;
    if p_reason is null or p_reason not in ('false_signal', 'not_this_property', 'duplicate', 'not_quality') then
      raise exception 'Dismissing a case needs a reason of dismissal' using hint = 'serverErrors.caseReasonNeeded';
    end if;
    update public.property_cases
    set state = 'dismissed', decision = 'dismissed', decision_reason = p_reason, decided_by = v_actor,
        decided_at = now(), is_current = false, resolved_at = null, resolved_note = null, updated_at = now()
    where id = p_case_id;
    perform public.property_case_event(p_case_id, 'dismissed', now(), v_actor, false,
      jsonb_build_object('reason', p_reason, 'from', v_case.state));
  elsif p_action = 'reopen' then
    if v_case.state not in ('accepted', 'dismissed', 'watching', 'resolved') then
      raise exception 'Case % is open already', p_case_id using hint = 'serverErrors.caseOpen';
    end if;
    if not v_case.is_current and exists (
         select 1 from public.property_cases c
         where c.host_id = v_case.host_id and c.family_id = v_case.family_id and c.is_current
           and coalesce(c.theme, c.category_id::text) = coalesce(v_case.theme, v_case.category_id::text)
           and c.id <> v_case.id) then
      raise exception 'Another case of the theme is open at this place' using hint = 'serverErrors.caseKeyTaken';
    end if;
    -- Back into work: a watched or resolved case comes back (one return more); a decided one is new.
    update public.property_cases
    set state = case when v_case.state in ('watching', 'resolved') then 'returned' else 'new' end::public.property_case_state,
        returns = returns + case when v_case.state in ('watching', 'resolved') then 1 else 0 end,
        last_returned_at = now(), is_current = true,
        decision = null, decision_reason = null, decided_by = null, decided_at = null, review_on = null,
        watch_until = null, watch_days = null, watch_stays_needed = null, watch_stays_seen = 0,
        watch_extended = false, resolved_at = null, resolved_note = null, updated_at = now()
    where id = p_case_id;
    perform public.property_case_event(p_case_id, 'reopened', now(), v_actor, false,
      jsonb_build_object('from', v_case.state));
    perform public.property_case_refresh(p_case_id, now());
  elsif p_action = 'extend' then
    if v_case.state <> 'watching' then
      raise exception 'Only a watched case can be watched longer' using hint = 'serverErrors.caseNotWatched';
    end if;
    if p_days is null or p_days not between 1 and (v_rules ->> 'max_watch_days')::integer then
      raise exception 'A watch is extended by 1 to % days', v_rules ->> 'max_watch_days'
        using hint = 'serverErrors.caseExtendDays';
    end if;
    update public.property_cases
    set watch_until = watch_until + p_days, watch_days = watch_days + p_days, updated_at = now()
    where id = p_case_id;
    perform public.property_case_event(p_case_id, 'watch_extended', now(), v_actor, false,
      jsonb_build_object('days', p_days, 'until', v_case.watch_until + p_days, 'by', 'hand'));
  elsif p_action = 'resolve' then
    if v_case.state not in ('new', 'returned', 'in_work', 'watching') then
      raise exception 'Case % cannot be set resolved from %', p_case_id, v_case.state
        using hint = 'serverErrors.caseNotOpen';
    end if;
    update public.property_cases
    set state = 'resolved', resolved_at = now(), resolved_note = 'manual', updated_at = now(),
        watch_until = case when state = 'watching' then watch_until end
    where id = p_case_id;
    perform public.property_case_event(p_case_id, 'state_set', now(), v_actor, false,
      jsonb_build_object('from', v_case.state, 'to', 'resolved', 'reason', coalesce(p_reason, 'automation_wrong')));
  elsif p_action = 'note' then
    if p_note is not null and char_length(p_note) > 2000 then
      raise exception 'A comment holds up to 2000 characters' using hint = 'serverErrors.caseNoteLong';
    end if;
    update public.property_cases set office_note = nullif(btrim(p_note), ''), updated_at = now()
    where id = p_case_id;
  else
    raise exception 'Unknown action %', p_action using hint = 'serverErrors.caseAction';
  end if;

  return public.property_case_detail(p_case_id);
end;
$$;

/**
 * The office links a task of the house to a case, or takes it away. A link by hand is never changed
 * by the night: one taken away stays away. A task moved here leaves the case that held it.
 */
create or replace function public.link_property_case_problem(p_case_id uuid, p_problem_id uuid, p_link boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host    uuid := public.property_case_guard();
  v_actor   uuid := auth.uid();
  v_case    public.property_cases;
  v_problem public.problems;
  v_old     record;
begin
  select * into v_case from public.property_cases c where c.id = p_case_id and c.host_id = v_host for update;
  if not found then
    raise exception 'Case % not found', p_case_id using errcode = 'no_data_found', hint = 'serverErrors.caseNotFound';
  end if;
  select * into v_problem from public.problems p where p.id = p_problem_id and p.host_id = v_host;
  if not found then
    raise exception 'Task % not found', p_problem_id using errcode = 'no_data_found', hint = 'serverErrors.caseTaskNotFound';
  end if;
  if public.signal_place_family(v_problem.property_id) is distinct from v_case.family_id then
    raise exception 'Task % is not of this place', p_problem_id using hint = 'serverErrors.caseTaskOtherPlace';
  end if;

  if p_link then
    -- It leaves any other case that held it.
    for v_old in
      select l.id, l.case_id from public.property_case_links l
      where l.problem_id = p_problem_id and not l.excluded and l.case_id <> p_case_id
    loop
      delete from public.property_case_links where id = v_old.id;
      perform public.property_case_event(v_old.case_id, 'work_unlinked', now(), v_actor, false,
        jsonb_build_object('problem_id', p_problem_id, 'by', 'hand', 'to_case', p_case_id));
      perform public.property_case_refresh(v_old.case_id, now());
    end loop;
    insert into public.property_case_links (case_id, host_id, problem_id, unit_kind, is_signal, is_work,
                                            signal_on, link_source, linked_by)
    values (p_case_id, v_host, p_problem_id, 'task', v_problem.source = 'staff', true,
            public.property_case_day(v_problem.created_at), 'manual', v_actor)
    on conflict (case_id, problem_id) where problem_id is not null
    do update set excluded = false, link_source = 'manual', linked_by = v_actor, linked_at = now();
    perform public.property_case_event(p_case_id, 'work_linked', now(), v_actor, false,
      jsonb_build_object('problem_id', p_problem_id, 'by', 'hand'));
  elsif exists (select 1 from public.property_case_links l
                where l.case_id = p_case_id and l.problem_id = p_problem_id and l.excluded) then
    -- Unlinked already (a second click, a retry): nothing to change, nothing to write.
    return public.property_case_detail(p_case_id);
  else
    insert into public.property_case_links (case_id, host_id, problem_id, unit_kind, is_signal, is_work,
                                            signal_on, link_source, excluded, linked_by)
    values (p_case_id, v_host, p_problem_id, 'task', v_problem.source = 'staff', true,
            public.property_case_day(v_problem.created_at), 'manual', true, v_actor)
    on conflict (case_id, problem_id) where problem_id is not null
    do update set excluded = true, link_source = 'manual', linked_by = v_actor, linked_at = now();
    perform public.property_case_event(p_case_id, 'work_unlinked', now(), v_actor, false,
      jsonb_build_object('problem_id', p_problem_id, 'by', 'hand'));
  end if;
  perform public.property_case_level(p_case_id);
  perform public.property_case_refresh(p_case_id, now());
  return public.property_case_detail(p_case_id);
end;
$$;

-- ===================================================================================== rights

revoke all on function public.property_case_rules() from public, anon;
revoke all on function public.property_case_area(text) from public, anon;
revoke all on function public.property_case_area_aspects(public.property_case_area) from public, anon;
revoke all on function public.property_case_watch_plan(public.property_case_area, boolean, boolean, boolean, boolean)
  from public, anon;
revoke all on function public.property_case_day(timestamptz) from public, anon;
revoke all on function public.property_case_problem_key(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_units(uuid, bigint, text, uuid, date) from public, anon, authenticated, service_role;
revoke all on function public.property_case_work(uuid, timestamptz, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.property_case_stays(uuid, bigint, date, date) from public, anon, authenticated, service_role;
revoke all on function public.property_case_event(uuid, public.property_case_event_kind, timestamptz, uuid, boolean, jsonb)
  from public, anon, authenticated, service_role;
revoke all on function public.property_case_refresh(uuid, timestamptz, boolean) from public, anon, authenticated, service_role;
revoke all on function public.property_case_same_item(uuid, bigint, uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_level(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_take(uuid, bigint, text, uuid, boolean, date)
  from public, anon, authenticated, service_role;
revoke all on function public.property_cases_sweep(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.property_cases_start(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_on_problem(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_on_step(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_cases_problem_trigger() from public, anon, authenticated, service_role;
revoke all on function public.property_cases_problems_trigger() from public, anon, authenticated, service_role;
revoke all on function public.property_cases_tasks_trigger() from public, anon, authenticated, service_role;
revoke all on function public.property_cases_steps_trigger() from public, anon, authenticated, service_role;
revoke all on function public.property_case_stuck(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_row(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_guard() from public, anon, authenticated, service_role;

revoke all on function public.property_cases_of_place(bigint) from public, anon;
revoke all on function public.property_case_detail(uuid) from public, anon;
revoke all on function public.decide_property_case(uuid, text, public.property_case_reason, date, integer, text)
  from public, anon;
revoke all on function public.link_property_case_problem(uuid, uuid, boolean) from public, anon;
grant execute on function public.property_cases_of_place(bigint) to authenticated;
grant execute on function public.property_case_detail(uuid) to authenticated;
grant execute on function public.decide_property_case(uuid, text, public.property_case_reason, date, integer, text)
  to authenticated;
grant execute on function public.link_property_case_problem(uuid, uuid, boolean) to authenticated;

-- ===================================================================================== the night

-- After refresh-property-quality (06:40 UTC), outside 03:00–04:40. A no-op until the company's start
-- day is set by the one-off load. cron.schedule is idempotent by name.
select cron.schedule(
  'refresh-property-cases',
  '55 6 * * *',
  $$select public.property_cases_sweep(h.id) from public.hosts h where h.property_cases_since is not null$$
);
