-- Property cases, stage 1, the owner's review of the stand (2026-11-29, CORE; docs/property-cases.md
-- §10–§13).
--
-- What he asked: every theme, chip, case and number of «Качество объектов» opens the list of its
-- sources; a theme of the portfolio opens its places, ordered by a priority anyone can recount; a case
-- shows what it is about, where, when, from what, what was done and its plan; the office makes a task
-- from a case; and all of it goes through API v1 and the MCP server.
--
-- A source is metadata, never words: its kind (a review, a guest's message, a task, a cleaner's
-- comment, a plan step), channel, day — or the week or month where only that is kept (a review keeps
-- its month) — aspect scores as numbers, theme, urgency, what exactly (the reader's subject, the
-- catalogue's category, the room) and links to our own records. No guest's text, name or booking is
-- read here; API v1 gets a narrower row still (api_quality_source_json): no titles, no names, no id of
-- a guest's review, no link of a review to the cleaning before its stay (docs/property-cases.md §5).
--
-- Additive: no table, column, policy or grant on a table changes. New: the sources of a theme and of a
-- case, the portfolio's table of a theme with its priority (one formula, quality_theme_priority; its
-- weights in quality_priority_weights, which the panel and the API read), the cases of every place for
-- the overview, a task made from a case, two API scopes and nine api_v1_* functions. Replaced, answering
-- more and nothing less: property_case_row and property_case_detail.
--
-- Needs 20261128130000_property_cases and 20261128120000_review_cleaning_links. Rollback:
-- docs/one-off-writes/property-case-sources-rollback.sql.

set local lock_timeout = '3s';

-- The scope registry (packages/shared/src/api/registry.json); the parity test compares this block
-- with it (20261028100000).
-- api-scopes:begin
insert into public.api_scopes (id, scope_group, action, sensitivity, status, operator) values
  ('quality:read', 'quality', 'read', 'normal', 'exposed', false),
  ('quality:decide', 'quality', 'write', 'normal', 'exposed', true)
on conflict (id) do update
  set scope_group = excluded.scope_group,
      action      = excluded.action,
      sensitivity = excluded.sensitivity,
      status      = excluded.status,
      operator    = excluded.operator;
-- api-scopes:end

-- ===================================================================================== the priority

/**
 * The weights of a theme's priority at a place: the one place they are written. The panel shows them
 * in its explanation and API v1 in its answer, so the number can be recounted by hand.
 */
create function public.quality_priority_weights()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    -- A critical task or category of the theme within 90 days; else an urgent signal (high).
    'critical', 4,
    'high', 2,
    -- Each signal of the last 90 days, up to the cap.
    'signal', 1,
    'signals_cap', 10,
    -- Each return of the theme's current case.
    'return', 2,
    -- The place's share of «плохо» in the theme's aspects (12 months) above the portfolio's, read on
    -- at least scores_min_rated rated reviews.
    'scores_below', 3,
    'scores_min_rated', 3,
    -- The theme's current case is stuck.
    'stuck', 3)
$$;

comment on function public.quality_priority_weights() is
  'The weights of a theme''s priority at a place (20261129120000, docs/property-cases.md §11).';

/** A theme's priority at a place: the sum of its parts, and the parts. */
create function public.quality_theme_priority(
  p_critical     boolean,
  p_high         boolean,
  p_signals_90   integer,
  p_returns      integer,
  p_scores_below boolean,
  p_stuck        boolean
)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  with w as (select public.quality_priority_weights() as j),
  parts as (
    select case when coalesce(p_critical, false) then (w.j ->> 'critical')::integer
                when coalesce(p_high, false) then (w.j ->> 'high')::integer
                else 0 end as critical,
           least(greatest(coalesce(p_signals_90, 0), 0), (w.j ->> 'signals_cap')::integer)
             * (w.j ->> 'signal')::integer as signals,
           greatest(coalesce(p_returns, 0), 0) * (w.j ->> 'return')::integer as returns,
           case when coalesce(p_scores_below, false) then (w.j ->> 'scores_below')::integer else 0 end as scores,
           case when coalesce(p_stuck, false) then (w.j ->> 'stuck')::integer else 0 end as stuck
    from w
  )
  select jsonb_build_object(
    'score', p.critical + p.signals + p.returns + p.scores + p.stuck,
    'parts', jsonb_build_object('critical', p.critical, 'signals', p.signals, 'returns', p.returns,
                                'scores', p.scores, 'stuck', p.stuck))
  from parts p
$$;

comment on function public.quality_theme_priority(boolean, boolean, integer, integer, boolean, boolean) is
  'A theme''s priority at a place by quality_priority_weights: score and parts (20261129120000).';

/** The highest aspect score: both channels rate aspects from 2 to 10 (Airbnb 5★ = 10). */
create function public.review_score_is_top(p_channel public.signal_channel, p_score numeric)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_channel is not null and p_score is not null and p_score >= 10
$$;

comment on function public.review_score_is_top(public.signal_channel, numeric) is
  'An aspect score at the top of its scale (10 of 2–10), beside review_score_is_bad (20261129120000).';

-- ===================================================================================== source parts

/** A review's scores of an area's aspects, as numbers: nothing else of the review. */
create function public.quality_review_aspects(p_ratings jsonb, p_area public.property_case_area)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(s.aspect, s.score::numeric), '{}'::jsonb)
  from jsonb_each_text(case when jsonb_typeof(p_ratings) = 'object' then p_ratings else '{}'::jsonb end)
         s(aspect, score)
  where s.aspect = any (public.property_case_area_aspects(p_area))
    and s.score ~ '^[0-9]{1,2}(\.[0-9]+)?$'
$$;

/** A task of ours as a source shows it: its title, state, people, category, room and photos. */
create function public.quality_source_task_json(p_problem_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', pr.id, 'title', pr.title, 'status', pr.status, 'source', pr.source,
    'created_at', pr.created_at, 'resolved_at', pr.resolved_at, 'closed_how', pr.closed_how,
    'priority', pr.priority, 'critical', pr.critical, 'due_on', pr.due_on,
    'archived', pr.archived_at is not null,
    'category_id', pr.category_id, 'category_name', cat.name, 'category_name_i18n', cat.name_i18n,
    'room_id', case when pp.parent_id is not null then pp.id end,
    'room_name', case when pp.parent_id is not null then pp.name end,
    'reported_by_name', rp.full_name,
    'assignee_name', (select ap.full_name from public.tasks t
                      join public.profiles ap on ap.id = t.assignee_id
                      where t.problem_id = pr.id order by t.created_at desc limit 1),
    'done_by_name', (select dp.full_name from public.profiles dp
                     where dp.id = coalesce(pr.completed_by,
                       (select t.completed_by from public.tasks t
                        where t.problem_id = pr.id and t.status = 'done'
                        order by t.completed_at desc nulls last limit 1))),
    'photos', (select count(*) from public.tasks t join public.task_media m on m.task_id = t.id
               where t.problem_id = pr.id and t.status = 'done' and m.kind = 'photo'
                 and m.deleted_at is null))
  from public.problems pr
  left join public.properties pp on pp.id = pr.property_id
  left join public.problem_categories cat on cat.id = pr.category_id
  left join public.profiles rp on rp.id = pr.reported_by
  where pr.id = p_problem_id
$$;

/**
 * The card a reader made of a guest's review, or of a conversation, about a theme: its kind, subject
 * and task. Only a card of that very theme speaks for it; a review read about something else says
 * nothing here.
 */
create function public.quality_source_finding(
  p_host             uuid,
  p_signal_id        uuid,
  p_conversation_key text,
  p_theme            text
)
returns table (kind public.signal_finding_kind, subject text, problem_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select x.kind, x.subject, x.problem_id
  from (
    select f.kind, f.subject, f.problem_id, f.created_at
    from public.signal_findings f
    where p_signal_id is not null and f.signal_id = p_signal_id
      and f.status not in ('rejected', 'dropped')
      and public.issue_theme_of_finding(f.kind, f.subject) = p_theme
    union all
    select f.kind, f.subject, f.problem_id, f.created_at
    from public.guest_signals g
    join public.signal_findings f on f.signal_id = g.id
    where p_conversation_key is not null
      and g.host_id = p_host and g.conversation_key = p_conversation_key
      and f.status not in ('rejected', 'dropped')
      and public.issue_theme_of_finding(f.kind, f.subject) = p_theme
  ) x
  order by (x.problem_id is not null) desc, x.created_at desc
  limit 1
$$;

/** What a source says of a guest's review: channel, scores of the area, room, the card and its task. */
create function public.quality_source_review_json(
  p_signal_id uuid,
  p_theme     text,
  p_area      public.property_case_area
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'signal_id', g.id, 'channel', g.channel, 'rating', g.rating,
    'aspects', public.quality_review_aspects(g.category_ratings, p_area),
    'room_id', r.id, 'room_name', r.name,
    'subject', fd.subject, 'finding_kind', fd.kind,
    'task', case when fd.problem_id is not null then public.quality_source_task_json(fd.problem_id) end,
    -- The cleaning before the stay: as review_cleaning_links itself, managers and admins alone, never
    -- reception (20261128120000, docs/property-cases.md §5); API v1 has no caller here and never gets it.
    'cleaning', case when coalesce(public.is_full_manager(), false) then (
                  select jsonb_build_object('id', tk.id, 'type', tk.type, 'scheduled_date', tk.scheduled_date,
                                            'status', tk.status, 'link_kind', l.link_kind)
                  from public.review_cleaning_links l
                  join public.tasks tk on tk.id = l.task_id
                  where l.signal_id = g.id and tk.status <> 'cancelled') end)
  from public.guest_signals g
  left join public.properties r on r.id = g.room_id and r.parent_id is not null
  left join lateral public.quality_source_finding(g.host_id, g.id, null, p_theme) fd on true
  where g.id = p_signal_id
$$;

/** Where a source's task, room and category stand in its row: the same keys for every kind. */
create function public.quality_source_lift(p_part jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select p_part
         || jsonb_build_object(
              'room_id', coalesce(p_part -> 'room_id', p_part -> 'task' -> 'room_id'),
              'room_name', coalesce(p_part -> 'room_name', p_part -> 'task' -> 'room_name'),
              'category_id', p_part -> 'task' -> 'category_id',
              'category_name', p_part -> 'task' -> 'category_name',
              'category_name_i18n', p_part -> 'task' -> 'category_name_i18n')
$$;

-- ===================================================================================== the sources

/**
 * The sources of a theme at a place (p_family) or at every place (null), in a window: each episode
 * «Качество объектов» counts, by the same rules (quality_theme_rows) — hidden reviews and test
 * listings left out, chats only while they are shown — so a number on a screen opens exactly its rows.
 * A review keeps its month; a chat its week (90 days), then its month; a task and a comment their day.
 */
create function public.quality_theme_source_rows(
  p_host   uuid,
  p_family bigint,
  p_theme  text,
  p_grain  text,
  p_from   date
)
returns table (on_day date, sort_id text, src jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select d.on_day, 'f:' || f.id::text,
         jsonb_build_object(
           'id', 'f:' || f.id::text, 'kind', k.kind, 'by_score', false,
           -- The layer the theme line counts it in: «3 жалобы · 2 находки · 1 заведено» open their rows.
           'layer', case f.layer when 'guest_review' then 'reviews' when 'found_at_work' then 'found'
                                 when 'staff_report' then 'reported' else 'messages' end,
           'property_id', f.property_id, 'property_name', pl.name, 'city', pl.city,
           'theme', f.theme, 'severity', f.severity, 'channel', f.channel,
           'critical', coalesce(pr.critical, false),
           'on', d.on_day, 'precision', d.prec)
         || public.quality_source_lift(case k.kind
              when 'review' then public.quality_source_review_json(f.signal_id, f.theme,
                                                                   public.property_case_area(f.theme))
              when 'message' then jsonb_build_object(
                'subject', mfd.subject, 'finding_kind', mfd.kind,
                'task', case when mfd.problem_id is not null
                             then public.quality_source_task_json(mfd.problem_id) end)
              when 'task' then jsonb_build_object('task', public.quality_source_task_json(pr.id))
              else jsonb_build_object(
                'step_id', st.id,
                'cleaning', case when tk.id is not null then jsonb_build_object(
                  'id', tk.id, 'type', tk.type, 'scheduled_date', tk.scheduled_date, 'status', tk.status) end)
            end)
  from public.issue_facts f
  join public.properties pl on pl.id = f.property_id
  left join public.guest_signals g on g.id = f.signal_id
  left join public.problems pr on pr.id = f.problem_id
  left join public.task_steps st on st.id = f.task_step_id
  left join public.tasks tk on tk.id = st.task_id
  cross join lateral (
    select case f.layer when 'guest_review' then 'review' when 'guest_message' then 'message'
                else case when f.problem_id is not null then 'task' else 'comment' end end as kind
  ) k
  cross join lateral (
    select case k.kind
             when 'review' then f.month
             when 'message' then coalesce(f.week, f.month)
             when 'task' then (pr.created_at at time zone 'Europe/Prague')::date
             else coalesce((st.completed_at at time zone 'Europe/Prague')::date, coalesce(f.week, f.month))
           end as on_day,
           case k.kind
             when 'review' then 'month'
             when 'message' then case when f.week is not null then 'week' else 'month' end
             when 'task' then 'day'
             else case when st.completed_at is not null then 'day'
                       when f.week is not null then 'week' else 'month' end
           end as prec
  ) d
  left join lateral public.quality_source_finding(f.host_id, null, f.conversation_key, f.theme) mfd
    on k.kind = 'message'
  where f.host_id = p_host
    and f.theme = p_theme
    and (p_family is null or f.property_id = p_family)
    and (f.layer <> 'guest_message' or public.guest_messages_shown(p_host))
    and not coalesce(g.is_hidden, false)
    and not public.analytics_is_test_listing(f.property_id)
    and case when p_grain = 'week' then f.week >= p_from else f.month >= p_from end
$$;

/**
 * The sources of a case: what it holds, signals and work alike, as the same rows, each with its link
 * (by hand or by the night, taken away, the one that brought it back).
 */
create function public.property_case_source_rows(p_case_id uuid)
returns table (on_day date, sort_id text, src jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select d.on_day, 'l:' || l.id::text,
         jsonb_build_object(
           'id', 'l:' || l.id::text, 'kind', d.kind, 'by_score', l.unit_kind = 'score',
           'property_id', c.family_id, 'property_name', fam.name,
           'theme', c.theme, 'on', d.on_day, 'precision', d.prec,
           'is_signal', l.is_signal, 'is_work', l.is_work,
           'severity', coalesce(pr.priority::text, mf.severity::text,
                                (select max(x.severity)::text from public.issue_facts x
                                 where x.signal_id = l.signal_id and x.theme = c.theme)),
           'critical', coalesce(pr.critical, false),
           'link', jsonb_build_object('id', l.id, 'source', l.link_source, 'excluded', l.excluded,
                                      'caused_return', l.caused_return, 'linked_at', l.linked_at,
                                      'linked_by_name', lb.full_name))
         || public.quality_source_lift(case l.unit_kind
              when 'task' then jsonb_build_object('task', public.quality_source_task_json(pr.id))
              when 'review' then public.quality_source_review_json(l.signal_id, c.theme, c.area)
              when 'score' then public.quality_source_review_json(l.signal_id, c.theme, c.area)
              when 'message' then jsonb_build_object(
                'channel', mf.channel,
                'subject', mfd.subject, 'finding_kind', mfd.kind,
                'task', case when mfd.problem_id is not null
                             then public.quality_source_task_json(mfd.problem_id) end)
              when 'comment' then jsonb_build_object(
                'step_id', st.id,
                'cleaning', case when tk.id is not null then jsonb_build_object(
                  'id', tk.id, 'type', tk.type, 'scheduled_date', tk.scheduled_date, 'status', tk.status) end)
              else jsonb_build_object('step', jsonb_build_object(
                'id', ps.id, 'plan_id', ps.plan_id, 'kind', ps.kind, 'title', ps.title,
                'title_i18n', ps.title_i18n, 'assignee_name', sa.full_name, 'due_on', ps.due_on,
                'launched_at', ps.launched_at, 'decided_at', ps.decided_at))
            end)
  from public.property_case_links l
  join public.property_cases c on c.id = l.case_id
  join public.properties fam on fam.id = c.family_id
  left join public.profiles lb on lb.id = l.linked_by
  left join public.problems pr on pr.id = l.problem_id
  left join public.task_steps st on st.id = l.task_step_id
  left join public.tasks tk on tk.id = st.task_id
  left join public.issue_facts mf on mf.id = l.issue_fact_id
  left join public.resolution_plan_steps ps on ps.id = l.plan_step_id
  left join public.profiles sa on sa.id = ps.assignee_id
  left join lateral public.quality_source_finding(c.host_id, null, mf.conversation_key, c.theme) mfd
    on l.unit_kind = 'message'
  cross join lateral (
    select case l.unit_kind when 'score' then 'review' else l.unit_kind end as kind,
           case l.unit_kind
             when 'task' then (pr.created_at at time zone 'Europe/Prague')::date
             when 'review' then date_trunc('month', l.signal_on::timestamp)::date
             when 'score' then date_trunc('month', l.signal_on::timestamp)::date
             when 'message' then coalesce(mf.week, mf.month, l.signal_on)
             -- A comment without its moment says its month: never finer than it is known.
             when 'comment' then coalesce((st.completed_at at time zone 'Europe/Prague')::date,
                                          date_trunc('month', l.signal_on::timestamp)::date)
             else coalesce((coalesce(ps.launched_at, ps.created_at) at time zone 'Europe/Prague')::date,
                           l.signal_on)
           end as on_day,
           case l.unit_kind
             when 'review' then 'month'
             when 'score' then 'month'
             when 'message' then case when mf.week is not null then 'week' else 'month' end
             when 'comment' then case when st.completed_at is not null then 'day' else 'month' end
             else 'day'
           end as prec
  ) d
  where l.case_id = p_case_id
$$;

/** The days a case's signals speak of, with how exactly each is known: for its first and last signal. */
create function public.property_case_signal_days(p_case_id uuid)
returns table (on_day date, prec text, rank integer)
language sql
stable
security definer
set search_path = ''
as $$
  select case l.unit_kind
           when 'review' then date_trunc('month', l.signal_on::timestamp)::date
           when 'score' then date_trunc('month', l.signal_on::timestamp)::date
           when 'comment' then coalesce((st.completed_at at time zone 'Europe/Prague')::date,
                                        date_trunc('month', l.signal_on::timestamp)::date)
           else l.signal_on end,
         case l.unit_kind
           when 'review' then 'month'
           when 'score' then 'month'
           when 'message' then case when mf.week is not null then 'week' else 'month' end
           when 'comment' then case when st.completed_at is not null then 'day' else 'month' end
           else 'day' end,
         case l.unit_kind
           when 'review' then 2 when 'score' then 2
           when 'message' then case when mf.week is not null then 1 else 2 end
           when 'comment' then case when st.completed_at is not null then 0 else 2 end
           else 0 end
  from public.property_case_links l
  left join public.task_steps st on st.id = l.task_step_id
  left join public.issue_facts mf on mf.id = l.issue_fact_id
  where l.case_id = p_case_id and l.is_signal and not l.excluded and l.signal_on is not null
$$;

-- ===================================================================================== the case

/**
 * A case as the list shows it (20261128130000), and what the owner asked to see without opening it:
 * the place, the first and last signal with how exactly they are known, the signals by kind, the work
 * (the five newest tasks: who, when, closed or not, with photos or not) and what exactly — the readers'
 * subjects, the catalogue's categories, the rooms.
 */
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
    'backfill', c.backfill,
    'place_name', fam.name,
    'first_signal', (select jsonb_build_object('on', d.on_day, 'precision', d.prec)
                     from public.property_case_signal_days(c.id) d order by d.on_day, d.rank limit 1),
    'last_signal', (select jsonb_build_object('on', d.on_day, 'precision', d.prec)
                    from public.property_case_signal_days(c.id) d order by d.on_day desc, d.rank limit 1),
    'by_kind', (select jsonb_build_object(
                  'review', count(*) filter (where l.unit_kind = 'review'),
                  'score', count(*) filter (where l.unit_kind = 'score'),
                  'message', count(*) filter (where l.unit_kind = 'message'),
                  'task', count(*) filter (where l.unit_kind = 'task'),
                  'comment', count(*) filter (where l.unit_kind = 'comment'))
                from public.property_case_links l
                where l.case_id = c.id and l.is_signal and not l.excluded),
    'work_items', coalesce((
      select jsonb_agg(w.j order by w.created_at desc, w.id)
      from (select public.quality_source_task_json(pr.id) as j, pr.created_at, pr.id
            from public.property_case_links l
            join public.problems pr on pr.id = l.problem_id
            where l.case_id = c.id and l.is_work and not l.excluded
            order by pr.created_at desc, pr.id
            limit 5) w), '[]'::jsonb),
    'plan_steps', (select count(*) from public.property_case_links l
                   where l.case_id = c.id and l.plan_step_id is not null and not l.excluded),
    'detail', jsonb_build_object(
      'subjects', coalesce((
        select jsonb_agg(distinct f.subject)
        from public.signal_findings f
        where f.subject <> 'other'
          and f.status not in ('rejected', 'dropped')
          and public.issue_theme_of_finding(f.kind, f.subject) is not distinct from c.theme
          and (f.signal_id in (select l.signal_id from public.property_case_links l
                               where l.case_id = c.id and l.signal_id is not null and not l.excluded)
               or f.problem_id in (select l.problem_id from public.property_case_links l
                                   where l.case_id = c.id and l.problem_id is not null and not l.excluded))),
        '[]'::jsonb),
      'categories', coalesce((
        select jsonb_agg(distinct jsonb_build_object('id', pc.id, 'name', pc.name, 'name_i18n', pc.name_i18n))
        from public.property_case_links l
        join public.problems pr on pr.id = l.problem_id
        join public.problem_categories pc on pc.id = pr.category_id
        where l.case_id = c.id and not l.excluded), '[]'::jsonb),
      'rooms', coalesce((
        select jsonb_agg(distinct jsonb_build_object('id', rm.id, 'name', rm.name))
        from public.property_case_links l
        join public.problems pr on pr.id = l.problem_id
        join public.properties rm on rm.id = pr.property_id and rm.parent_id is not null
        where l.case_id = c.id and not l.excluded), '[]'::jsonb)))
  from public.property_cases c
  join public.properties fam on fam.id = c.family_id
  left join public.problem_categories cat on cat.id = c.category_id
  left join public.profiles dp on dp.id = c.decided_by
  where c.id = p_case_id
$$;

/**
 * One case with its journal and what it holds, for its page (20261128130000), and now its sources
 * (newest first) and the plans of its place that hold a step of its theme. The office only; null when
 * not the company's.
 */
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
                        where l.problem_id = pr.id and l.case_id = v_case.id and not l.excluded)), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(r.src order by r.on_day desc, r.sort_id desc)
      from public.property_case_source_rows(v_case.id) r), '[]'::jsonb),
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'title', p.title, 'status', p.status, 'created_at', p.created_at,
               'launched_at', p.launched_at,
               'steps', (select coalesce(jsonb_agg(jsonb_build_object(
                            'id', st.id, 'kind', st.kind, 'title', st.title, 'title_i18n', st.title_i18n,
                            'assignee_name', ap.full_name, 'due_on', st.due_on,
                            'launched_at', st.launched_at, 'decided_at', st.decided_at,
                            'task', case when tp.id is not null
                                         then jsonb_build_object('id', tp.id, 'status', tp.status) end)
                          order by st.sort_order, st.id), '[]'::jsonb)
                         from public.resolution_plan_steps st
                         left join public.profiles ap on ap.id = st.assignee_id
                         left join public.problems tp
                           on st.kind = 'repair' and tp.id = coalesce(st.linked_problem_id, st.id)
                         where st.plan_id = p.id and st.theme = v_case.theme))
             order by p.created_at desc, p.id)
      from public.resolution_plans p
      join public.properties pp on pp.id = p.property_id
      where p.host_id = v_host and coalesce(pp.parent_id, pp.id) = v_case.family_id
        and p.status <> 'cancelled'
        and v_case.theme is not null
        and exists (select 1 from public.resolution_plan_steps s
                    where s.plan_id = p.id and s.theme = v_case.theme)), '[]'::jsonb));
end;
$$;

-- ===================================================================================== the overview

/**
 * The current case of every theme at every place of the company, for the overview's chips, tiles and
 * its filter «Показать»: state, returns, critical, stuck. With the start day: null — not started, and
 * the overview keeps the labels it had. The office only.
 */
create function public.property_cases_overview()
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
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'property_id', c.family_id, 'theme', c.theme, 'category_id', c.category_id,
               'state', c.state, 'returns', c.returns, 'critical', c.critical,
               'stuck', public.property_case_stuck(c.id) is not null)
             order by c.family_id, c.theme nulls last, c.opened_at, c.id)
      from public.property_cases c
      where c.host_id = v_host and c.is_current), '[]'::jsonb));
end;
$$;

/**
 * The sources of a theme in a window: at one place (a house of the company, not a test listing; else
 * null) or at all of them. The newest first, the first 1000; `total` counts them all. At a place, with
 * the cases of the theme there (the current first). The office only.
 */
create function public.quality_theme_sources(
  p_theme       text,
  p_property_id bigint default null,
  p_window      text default '12m'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_host  uuid := public.quality_guard(p_window);
  v_today date := (now() at time zone 'Europe/Prague')::date;
  v_area  public.property_case_area;
  v_b     record;
  v_place public.properties;
  v_rows  jsonb;
  v_total integer;
begin
  if p_theme is null or not exists (select 1 from public.issue_themes t where t.code = p_theme) then
    raise exception 'Unknown theme %', p_theme
      using errcode = 'invalid_parameter_value', hint = 'serverErrors.qualityThemeUnknown';
  end if;
  if p_property_id is not null then
    select * into v_place from public.properties p
    where p.id = p_property_id and p.host_id = v_host and p.parent_id is null
      and not public.analytics_is_test_listing(p.id);
    if not found then
      return null;
    end if;
  end if;
  v_area := public.property_case_area(p_theme);
  select * into v_b from public.quality_bounds(p_window, v_today);

  select count(*)::integer,
         coalesce(jsonb_agg(x.src order by x.on_day desc, x.sort_id desc) filter (where x.n <= 1000),
                  '[]'::jsonb)
    into v_total, v_rows
  from (select r.*, row_number() over (order by r.on_day desc, r.sort_id desc) as n
        from public.quality_theme_source_rows(v_host, v_place.id, p_theme, v_b.grain, v_b.from_day) r) x;

  return jsonb_build_object(
    'theme', p_theme, 'area', v_area,
    'aspects', to_jsonb(public.property_case_area_aspects(v_area)),
    'window', p_window, 'grain', v_b.grain, 'from', v_b.from_day, 'today', v_today,
    'since', (select h.property_cases_since from public.hosts h where h.id = v_host),
    'place', case when v_place.id is not null
                  then jsonb_build_object('id', v_place.id, 'name', v_place.name, 'city', v_place.city) end,
    'cases', case when v_place.id is null then '[]'::jsonb else coalesce((
               select jsonb_agg(public.property_case_row(c.id) order by c.is_current desc, c.opened_at desc, c.id)
               from public.property_cases c
               where c.host_id = v_host and c.family_id = v_place.id and c.theme = p_theme), '[]'::jsonb) end,
    'total', v_total,
    'rows', v_rows);
end;
$$;

-- ===================================================================================== a theme across the portfolio

/**
 * Rated reviews of 12 months (p_from on) by house and area: how many rated the area's aspects, how
 * many gave «плохо» in one of them, how many the top score in all of them. Hidden reviews and test
 * listings are left out.
 */
create function public.quality_area_scores(p_host uuid, p_from date)
returns table (family_id bigint, area public.property_case_area, rated integer, bad integer, top integer)
language sql
stable
security definer
set search_path = ''
as $$
  -- One pass over the reviews' scores; each aspect finds its area by a join, not a call per review.
  with aspects as (
    select a.area, unnest(public.property_case_area_aspects(a.area)) as aspect
    from unnest(enum_range(null::public.property_case_area)) a(area)
  ),
  per_review as (
    select g.id, coalesce(p.parent_id, p.id) as family_id, x.area,
           bool_or(public.review_score_is_bad(g.channel, s.score::numeric)) as bad,
           bool_and(public.review_score_is_top(g.channel, s.score::numeric)) as top
    from public.guest_signals g
    join public.properties p on p.id = g.property_id
    cross join lateral jsonb_each_text(case when jsonb_typeof(g.category_ratings) = 'object'
                                            then g.category_ratings else '{}'::jsonb end) s(aspect, score)
    join aspects x on x.aspect = s.aspect
    where g.host_id = p_host and g.kind = 'review' and not g.is_hidden
      and coalesce(g.departure_date, (g.submitted_at at time zone 'Europe/Prague')::date) >= p_from
      and s.score ~ '^[0-9]{1,2}(\.[0-9]+)?$'
    group by g.id, coalesce(p.parent_id, p.id), x.area
  )
  select r.family_id, r.area, count(*)::integer,
         (count(*) filter (where r.bad))::integer, (count(*) filter (where r.top))::integer
  from per_review r
  where not public.analytics_is_test_listing(r.family_id)
  group by r.family_id, r.area
$$;

/**
 * A theme (or every theme: null) at each house (or one: p_family) with something said of it in 12
 * months or a current case: signals of 90 days and of 12 months by kind, the last signal, rated reviews
 * of the theme's aspects with their «плохо» and top scores, the current case, and the priority
 * (quality_theme_priority). Counted as the sources are (quality_theme_source_rows).
 */
create function public.quality_theme_board(p_host uuid, p_theme text, p_family bigint)
returns table (theme text, property_id bigint, src jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  with b as (
    select (now() at time zone 'Europe/Prague')::date as today,
           (date_trunc('month', (now() at time zone 'Europe/Prague')::date::timestamp)
              - interval '11 months')::date as year_from
  ),
  places as (
    select p.id, p.name, p.city
    from public.properties p
    where p.host_id = p_host and p.parent_id is null and not public.analytics_is_test_listing(p.id)
      and (p_family is null or p.id = p_family)
  ),
  facts as (
    select f.property_id, f.theme, f.severity,
           coalesce(f.week, f.month) as day,
           case when f.layer = 'guest_review' then 'review' when f.layer = 'guest_message' then 'message'
                when f.problem_id is not null then 'task' else 'comment' end as kind,
           case f.layer
             when 'guest_review' then f.month
             when 'guest_message' then coalesce(f.week, f.month)
             else coalesce((coalesce(pr.created_at, st.completed_at) at time zone 'Europe/Prague')::date,
                           coalesce(f.week, f.month)) end as on_day,
           case f.layer
             when 'guest_review' then 2
             when 'guest_message' then case when f.week is not null then 1 else 2 end
             else case when coalesce(pr.created_at, st.completed_at) is not null then 0
                       when f.week is not null then 1 else 2 end end as rank,
           coalesce(pr.critical, false) as critical
    from public.issue_facts f
    join places pl on pl.id = f.property_id
    cross join b
    left join public.guest_signals g on g.id = f.signal_id
    left join public.problems pr on pr.id = f.problem_id
    left join public.task_steps st on st.id = f.task_step_id
    where f.host_id = p_host
      and (p_theme is null or f.theme = p_theme)
      and (f.layer <> 'guest_message' or public.guest_messages_shown(p_host))
      and not coalesce(g.is_hidden, false)
      and f.month >= b.year_from
  ),
  said as (
    select x.property_id, x.theme,
           (count(*) filter (where x.day >= b.today - 90))::integer as signals_90,
           count(*)::integer as signals_12m,
           jsonb_build_object(
             'review', count(*) filter (where x.kind = 'review'),
             'message', count(*) filter (where x.kind = 'message'),
             'task', count(*) filter (where x.kind = 'task'),
             'comment', count(*) filter (where x.kind = 'comment')) as by_kind,
           coalesce(bool_or(x.critical and x.day >= b.today - 90), false) as critical,
           coalesce(bool_or(x.severity = 'high' and x.day >= b.today - 90), false) as high,
           (array_agg(jsonb_build_object('on', x.on_day,
                                         'precision', case x.rank when 0 then 'day' when 1 then 'week' else 'month' end)
                      order by x.on_day desc, x.rank))[1] as last_signal
    from facts x
    cross join b
    group by x.property_id, x.theme
  ),
  cases as (
    select c.id, c.family_id, c.theme, c.state, c.returns, c.critical,
           public.property_case_stuck(c.id) is not null as stuck
    from public.property_cases c
    join places pl on pl.id = c.family_id
    where c.host_id = p_host and c.is_current and c.theme is not null
      and (p_theme is null or c.theme = p_theme)
  ),
  keys as (
    select s.property_id, s.theme from said s
    union
    select c.family_id, c.theme from cases c
  ),
  scores as (
    select * from public.quality_area_scores(p_host, (select b.year_from from b))
  ),
  portfolio as (
    select s.area, sum(s.rated) as rated, sum(s.bad) as bad, sum(s.top) as top
    from scores s
    group by s.area
  )
  select k.theme, k.property_id,
         jsonb_build_object(
           'theme', k.theme, 'area', public.property_case_area(k.theme),
           'property_id', pl.id, 'name', pl.name, 'city', pl.city,
           'signals_90', coalesce(s.signals_90, 0), 'signals_12m', coalesce(s.signals_12m, 0),
           'by_kind', coalesce(s.by_kind, jsonb_build_object('review', 0, 'message', 0, 'task', 0, 'comment', 0)),
           'last_signal', s.last_signal,
           'rated', coalesce(sc.rated, 0), 'bad', coalesce(sc.bad, 0), 'top', coalesce(sc.top, 0),
           'bad_share', case when sc.rated > 0 then round(sc.bad::numeric / sc.rated, 3) end,
           'top_share', case when sc.rated > 0 then round(sc.top::numeric / sc.rated, 3) end,
           'scores_below', v.below,
           'case', case when c.id is not null then jsonb_build_object(
                     'id', c.id, 'state', c.state, 'returns', c.returns, 'critical', c.critical,
                     'stuck', c.stuck) end,
           'critical', v.critical, 'high', coalesce(s.high, false),
           'priority', public.quality_theme_priority(v.critical, coalesce(s.high, false),
                                                     coalesce(s.signals_90, 0), coalesce(c.returns, 0),
                                                     v.below, coalesce(c.stuck, false)))
  from keys k
  join places pl on pl.id = k.property_id
  left join said s on s.property_id = k.property_id and s.theme = k.theme
  left join cases c on c.family_id = k.property_id and c.theme = k.theme
  left join scores sc on sc.family_id = k.property_id and sc.area = public.property_case_area(k.theme)
  left join portfolio po on po.area = public.property_case_area(k.theme)
  cross join lateral (
    -- Critical: a critical task of the theme within 90 days, or its current case critical and open.
    select coalesce(s.critical, false)
           or (coalesce(c.critical, false) and c.state in ('new', 'in_work', 'watching', 'returned')) as critical,
           coalesce(sc.rated, 0) >= (public.quality_priority_weights() ->> 'scores_min_rated')::integer
             and coalesce(po.rated, 0) > 0
             and sc.bad::numeric / nullif(sc.rated, 0) > po.bad::numeric / nullif(po.rated, 0) as below
  ) v
$$;

/**
 * A theme of the portfolio for its page: each house with something said of it (quality_theme_board),
 * the highest priority first; the portfolio's share of «плохо» and top scores in the theme's aspects;
 * the weights of the priority. The office only.
 */
create function public.quality_theme_places(p_theme text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_host  uuid := public.quality_guard('12m');
  v_today date := (now() at time zone 'Europe/Prague')::date;
  v_from  date := (date_trunc('month', v_today::timestamp) - interval '11 months')::date;
  v_area  public.property_case_area;
begin
  if p_theme is null or not exists (select 1 from public.issue_themes t where t.code = p_theme) then
    raise exception 'Unknown theme %', p_theme
      using errcode = 'invalid_parameter_value', hint = 'serverErrors.qualityThemeUnknown';
  end if;
  v_area := public.property_case_area(p_theme);
  return jsonb_build_object(
    'theme', p_theme, 'area', v_area,
    'aspects', to_jsonb(public.property_case_area_aspects(v_area)),
    'today', v_today, 'from', v_from,
    'since', (select h.property_cases_since from public.hosts h where h.id = v_host),
    'weights', public.quality_priority_weights(),
    'portfolio', (select jsonb_build_object('rated', coalesce(sum(s.rated), 0), 'bad', coalesce(sum(s.bad), 0),
                                            'top', coalesce(sum(s.top), 0))
                  from public.quality_area_scores(v_host, v_from) s where s.area = v_area),
    'places', coalesce((
      select jsonb_agg(b.src order by (b.src -> 'priority' ->> 'score')::integer desc,
                                      (b.src ->> 'signals_12m')::integer desc, b.src ->> 'name', b.property_id)
      from public.quality_theme_board(v_host, p_theme, null) b), '[]'::jsonb));
end;
$$;

-- ===================================================================================== a task from a case

/**
 * The office makes a task from a case: on the case's house, with its category unless another is
 * named, the case's theme set by hand, and linked to the case by hand — through report_problem,
 * set_problem_theme and link_property_case_problem, as the panel's own calls. p_problem_id is minted
 * by the caller: a repeat answers the same task and adds nothing. Returns the case.
 */
create function public.create_property_case_task(
  p_case_id     uuid,
  p_problem_id  uuid,
  p_title       text,
  p_description text default null,
  p_priority    public.problem_priority default 'normal',
  p_critical    boolean default null,
  p_category_id uuid default null,
  p_due_on      date default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host    uuid := public.property_case_guard();
  v_case    public.property_cases;
  v_problem public.problems;
begin
  select * into v_case from public.property_cases c where c.id = p_case_id and c.host_id = v_host;
  if not found then
    raise exception 'Case % not found', p_case_id using errcode = 'no_data_found', hint = 'serverErrors.caseNotFound';
  end if;
  if not v_case.is_current then
    raise exception 'Case % is no longer the current one of its theme', p_case_id
      using hint = 'serverErrors.caseNotCurrent';
  end if;

  v_problem := public.report_problem(
    p_id          => p_problem_id,
    p_title       => p_title,
    p_description => p_description,
    p_priority    => coalesce(p_priority, 'normal'),
    p_property_id => v_case.family_id,
    p_task_id     => null,
    p_critical    => p_critical,
    p_category_id => coalesce(p_category_id, v_case.category_id),
    p_due_on      => p_due_on);
  -- A repeated id answers the task it made: of this house, or it is another task altogether.
  if public.signal_place_family(v_problem.property_id) is distinct from v_case.family_id then
    raise exception 'Task % is not of this place', p_problem_id using hint = 'serverErrors.caseTaskOtherPlace';
  end if;

  if v_case.theme is not null and not exists (
       select 1 from public.problem_themes t
       where t.problem_id = p_problem_id and t.theme = v_case.theme and t.source = 'manual') then
    perform public.set_problem_theme(p_problem_id, v_case.theme);
  end if;
  -- The theme may have linked it already (the night's rule, at once): then the link only becomes the
  -- office's, without a second line in the journal.
  update public.property_case_links l
  set link_source = 'manual', linked_by = auth.uid()
  where l.case_id = p_case_id and l.problem_id = p_problem_id and not l.excluded
    and l.link_source = 'auto';
  if not exists (select 1 from public.property_case_links l
                 where l.case_id = p_case_id and l.problem_id = p_problem_id and not l.excluded) then
    perform public.link_property_case_problem(p_case_id, p_problem_id, true);
  end if;
  return public.property_case_detail(p_case_id) || jsonb_build_object('created_task_id', p_problem_id);
end;
$$;

-- ===================================================================================== API v1

/**
 * A source in API v1: metadata only — kind, channel, day or month, scores, labels, what exactly, the
 * ids of our task, cleaning (a comment's) and plan step. Never a title, a name, the id of a guest's
 * review, or the cleaning before a guest's stay.
 */
create function public.api_quality_source_json(p_row jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_row ->> 'id',
    'kind', p_row ->> 'kind',
    'by_score', coalesce((p_row ->> 'by_score')::boolean, false),
    'property_id', (p_row ->> 'property_id')::bigint,
    'room_id', (p_row ->> 'room_id')::bigint,
    'channel', p_row ->> 'channel',
    'on', p_row ->> 'on',
    'precision', p_row ->> 'precision',
    'theme', p_row ->> 'theme',
    'severity', p_row ->> 'severity',
    'critical', coalesce((p_row ->> 'critical')::boolean, false),
    'rating', (p_row ->> 'rating')::numeric,
    'aspects', case when jsonb_typeof(p_row -> 'aspects') = 'object' then p_row -> 'aspects' else '{}'::jsonb end,
    'subject', p_row ->> 'subject',
    'finding_kind', p_row ->> 'finding_kind',
    'category_id', p_row ->> 'category_id',
    'task_id', p_row -> 'task' ->> 'id',
    'task_status', p_row -> 'task' ->> 'status',
    'cleaning_id', case when p_row ->> 'kind' = 'comment' then p_row -> 'cleaning' ->> 'id' end,
    'plan_id', p_row -> 'step' ->> 'plan_id',
    'plan_step_id', p_row -> 'step' ->> 'id',
    'step_kind', p_row -> 'step' ->> 'kind',
    'link', case when jsonb_typeof(p_row -> 'link') = 'object' then jsonb_build_object(
              'source', p_row -> 'link' ->> 'source',
              'excluded', (p_row -> 'link' ->> 'excluded')::boolean,
              'caused_return', (p_row -> 'link' ->> 'caused_return')::boolean,
              'is_signal', coalesce((p_row ->> 'is_signal')::boolean, false),
              'is_work', coalesce((p_row ->> 'is_work')::boolean, false)) end)
$$;

/** A case in API v1: its state and numbers, people by id; no office comment, no names. */
create function public.api_quality_case_json(p_case_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'property_id', c.family_id, 'theme', c.theme, 'category_id', c.category_id,
    'area', c.area, 'state', c.state, 'is_current', c.is_current, 'severity', c.severity,
    'critical', c.critical,
    'opened_at', public.api_ts(c.opened_at), 'opened_by_rule', c.opened_by_rule,
    'first_signal', r.j -> 'first_signal', 'last_signal', r.j -> 'last_signal',
    'signals', (r.j ->> 'signals')::integer,
    'signals_by_kind', r.j -> 'by_kind',
    'work', (r.j ->> 'work')::integer, 'open_work', (r.j ->> 'open_work')::integer,
    'first_action_at', public.api_ts(c.first_action_at), 'fixed_at', public.api_ts(c.fixed_at),
    'fix_evidence', c.fix_evidence,
    'watch_until', c.watch_until, 'watch_days', c.watch_days,
    'watch_stays_needed', c.watch_stays_needed, 'watch_stays_seen', c.watch_stays_seen,
    'watch_extended', c.watch_extended,
    'resolved_at', public.api_ts(c.resolved_at), 'resolved_note', c.resolved_note,
    'returns', c.returns, 'last_returned_at', public.api_ts(c.last_returned_at),
    'decision_reason', c.decision_reason, 'decided_at', public.api_ts(c.decided_at),
    'decided_by', c.decided_by, 'review_on', c.review_on,
    -- Why it waits too long, and since when: the API's own time format.
    'stuck', case when jsonb_typeof(r.j -> 'stuck') = 'object' then jsonb_build_object(
               'reason', r.j -> 'stuck' ->> 'reason',
               'level', r.j -> 'stuck' ->> 'level',
               'since', public.api_ts((r.j -> 'stuck' ->> 'since')::timestamptz),
               'hours', (r.j -> 'stuck' ->> 'hours')::integer,
               'returns', (r.j -> 'stuck' ->> 'returns')::integer,
               'review_on', (r.j -> 'stuck' ->> 'review_on')::date) end,
    'backfill', c.backfill,
    'created_at', public.api_ts(c.created_at), 'updated_at', public.api_ts(c.updated_at))
  from public.property_cases c
  -- offset 0: the row is built once, not once for each key read from it.
  cross join lateral (select public.property_case_row(c.id) as j offset 0) r
  where c.id = p_case_id
$$;

/**
 * A line of a case's journal in API v1: its codes, numbers and the ids of our own records, by name.
 * The night also notes the id of a guest's review, a chat's label, a comment's step and the day a
 * signal speaks of (a review's stay week among them): none of these leaves through the API.
 */
create function public.api_quality_event_params(p_params jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.key, p.value), '{}'::jsonb)
  from jsonb_each(case when jsonb_typeof(p_params) = 'object' then p_params else '{}'::jsonb end) p
  where p.key in ('rule', 'unit', 'problem_id', 'plan_step_id', 'to_case', 'by', 'from', 'to', 'reason',
                  'review_on', 'evidence', 'photos', 'closed_how', 'days', 'stays', 'until', 'doubled',
                  'after_return', 'seen', 'needed', 'returns', 'note')
$$;

/** A case in API v1 with its journal (codes and ids, never words), sources and plans. */
create function public.api_quality_case_detail_json(p_case_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.api_quality_case_json(c.id) || jsonb_build_object(
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'kind', e.kind, 'at', public.api_ts(e.at),
                                          'actor_id', e.actor_id, 'backfill', e.backfill,
                                          'params', public.api_quality_event_params(e.params))
                       order by e.at, e.id)
      from public.property_case_events e where e.case_id = c.id), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(public.api_quality_source_json(r.src) order by r.on_day desc, r.sort_id desc)
      from public.property_case_source_rows(c.id) r), '[]'::jsonb),
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'title', public.api_mask_codes(p.title), 'status', p.status,
               'launched_at', public.api_ts(p.launched_at), 'created_at', public.api_ts(p.created_at),
               'steps', (select coalesce(jsonb_agg(jsonb_build_object(
                            'id', st.id, 'kind', st.kind, 'title', public.api_mask_codes(st.title),
                            'assignee_id', st.assignee_id, 'due_on', st.due_on,
                            'launched_at', public.api_ts(st.launched_at), 'decided_at', public.api_ts(st.decided_at),
                            'task_id', tp.id)
                          order by st.sort_order, st.id), '[]'::jsonb)
                         from public.resolution_plan_steps st
                         left join public.problems tp
                           on st.kind = 'repair' and tp.id = coalesce(st.linked_problem_id, st.id)
                         where st.plan_id = p.id and st.theme = c.theme))
             order by p.created_at desc, p.id)
      from public.resolution_plans p
      join public.properties pp on pp.id = p.property_id
      where p.host_id = c.host_id and coalesce(pp.parent_id, pp.id) = c.family_id
        and p.status <> 'cancelled' and c.theme is not null
        and exists (select 1 from public.resolution_plan_steps s
                    where s.plan_id = p.id and s.theme = c.theme)), '[]'::jsonb))
  from public.property_cases c
  where c.id = p_case_id
$$;

/** A house's theme in API v1: numbers, scores, the case by id, the priority; no name. */
create function public.api_quality_place_json(p_row jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'property_id', (p_row ->> 'property_id')::bigint,
    'signals_90', (p_row ->> 'signals_90')::integer,
    'signals_12m', (p_row ->> 'signals_12m')::integer,
    'signals_by_kind', p_row -> 'by_kind',
    'last_signal', p_row -> 'last_signal',
    'rated', (p_row ->> 'rated')::integer,
    'bad', (p_row ->> 'bad')::integer,
    'top', (p_row ->> 'top')::integer,
    'bad_share', (p_row ->> 'bad_share')::numeric,
    'top_share', (p_row ->> 'top_share')::numeric,
    'scores_below_portfolio', coalesce((p_row ->> 'scores_below')::boolean, false),
    'case', p_row -> 'case',
    'critical', coalesce((p_row ->> 'critical')::boolean, false),
    'high', coalesce((p_row ->> 'high')::boolean, false),
    'priority', p_row -> 'priority')
$$;

/** A case the key may see: the company's, of a property the key may read. */
create function public.api_quality_case_of(p_ctx public.api_context, p_case_id uuid)
returns public.property_cases
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_case public.property_cases;
begin
  select * into v_case from public.property_cases c where c.id = p_case_id and c.host_id = p_ctx.host_id;
  if not found or not public.api_allows_property(p_ctx, v_case.family_id) then
    perform public.api_not_found('Case');
  end if;
  return v_case;
end;
$$;

/** A theme API v1 knows: else a 400 naming the field. */
create function public.api_quality_theme_check(p_theme text, p_field text)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_theme is not null and not exists (select 1 from public.issue_themes t where t.code = p_theme) then
    raise exception 'Unknown theme %', p_theme
      using errcode = 'invalid_parameter_value', hint = 'api:invalid-request',
            detail = jsonb_build_object('name', p_field)::text;
  end if;
end;
$$;

/**
 * GET /v1/cases — the cases of the company, oldest first. By default the current open ones (new, in
 * work, watched, returned); `state` names others, `include_closed` adds every other. A key limited to
 * some properties reads the cases of their houses.
 */
create function public.api_v1_list_cases(
  p_digest         text,
  p_property_id    bigint default null,
  p_area           text default null,
  p_state          text[] default null,
  p_stuck          boolean default null,
  p_theme          text default null,
  p_include_closed boolean default false,
  p_after_opened   timestamptz default null,
  p_after_id       uuid default null,
  p_limit          integer default 50
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ctx    public.api_context := public.api_authorize(p_digest, 'quality:read');
  v_family bigint := case when p_property_id is not null then public.signal_place_family(p_property_id) end;
begin
  perform public.api_quality_theme_check(p_theme, 'theme');
  return (
    select coalesce(jsonb_agg(public.api_quality_case_json(c.id) || jsonb_build_object('_sort', c.opened_at)
                              order by c.opened_at, c.id), '[]'::jsonb)
    from (select pc.* from public.property_cases pc
          where pc.host_id = v_ctx.host_id
            and public.api_allows_property(v_ctx, pc.family_id)
            and (p_property_id is null or pc.family_id = v_family)
            and (p_area is null or pc.area::text = p_area)
            and (p_theme is null or pc.theme = p_theme)
            and case when p_state is not null then pc.state::text = any (p_state)
                     when coalesce(p_include_closed, false) then true
                     else pc.is_current and pc.state in ('new', 'in_work', 'watching', 'returned') end
            and (p_stuck is null or (public.property_case_stuck(pc.id) is not null) = p_stuck)
            and (p_after_id is null or (pc.opened_at, pc.id) > (p_after_opened, p_after_id))
          order by pc.opened_at, pc.id
          limit least(greatest(p_limit, 1), 200) + 1) c);
end;
$$;

/** GET /v1/cases/{id} — a case with its journal, sources and plans. */
create function public.api_v1_get_case(p_digest text, p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ctx  public.api_context := public.api_authorize(p_digest, 'quality:read');
  v_case public.property_cases := public.api_quality_case_of(v_ctx, p_id);
begin
  return public.api_quality_case_detail_json(v_case.id);
end;
$$;

/** GET /v1/cases/{id}/sources — what a case holds, the newest first, by kind and channel. */
create function public.api_v1_list_case_sources(
  p_digest  text,
  p_id      uuid,
  p_kind    text[] default null,
  p_channel text[] default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ctx  public.api_context := public.api_authorize(p_digest, 'quality:read');
  v_case public.property_cases := public.api_quality_case_of(v_ctx, p_id);
begin
  return (
    select coalesce(jsonb_agg(public.api_quality_source_json(r.src) order by r.on_day desc, r.sort_id desc),
                    '[]'::jsonb)
    from public.property_case_source_rows(v_case.id) r
    where (p_kind is null or r.src ->> 'kind' = any (p_kind))
      and (p_channel is null or r.src ->> 'channel' = any (p_channel)));
end;
$$;

/**
 * GET /v1/quality/themes — the themes said in 12 months, the most said first, each with its houses
 * and their priority (quality_theme_board); one theme by `theme`, one house by `property_id`. A key
 * limited to some properties reads their houses alone.
 */
create function public.api_v1_list_quality_themes(
  p_digest      text,
  p_theme       text default null,
  p_property_id bigint default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ctx    public.api_context := public.api_authorize(p_digest, 'quality:read');
  v_family bigint := case when p_property_id is not null then public.signal_place_family(p_property_id) end;
begin
  perform public.api_quality_theme_check(p_theme, 'theme');
  if p_property_id is not null and (v_family is null or not public.api_allows_property(v_ctx, v_family)
                                    or not exists (select 1 from public.properties p
                                                   where p.id = v_family and p.host_id = v_ctx.host_id)) then
    perform public.api_not_found('Property');
  end if;
  return (
    select coalesce(jsonb_agg(t.j order by t.signals_12m desc, t.theme), '[]'::jsonb)
    from (
      select b.theme, sum((b.src ->> 'signals_12m')::integer) as signals_12m,
             jsonb_build_object(
               'theme', b.theme,
               'area', public.property_case_area(b.theme),
               'signals_90', sum((b.src ->> 'signals_90')::integer),
               'signals_12m', sum((b.src ->> 'signals_12m')::integer),
               'places', jsonb_agg(public.api_quality_place_json(b.src)
                                   order by (b.src -> 'priority' ->> 'score')::integer desc,
                                            (b.src ->> 'signals_12m')::integer desc, b.property_id)) as j
      from public.quality_theme_board(v_ctx.host_id, p_theme, v_family) b
      where public.api_allows_property(v_ctx, b.property_id)
      group by b.theme
    ) t);
end;
$$;

/**
 * GET /v1/quality/sources — the sources of a theme in a window (12 months unless `window` says
 * otherwise), the newest first, at every house or one; by kind and channel.
 */
create function public.api_v1_list_quality_sources(
  p_digest      text,
  p_theme       text,
  p_property_id bigint default null,
  p_window      text default null,
  p_kind        text[] default null,
  p_channel     text[] default null,
  p_after_on    date default null,
  p_after_id    text default null,
  p_limit       integer default 50
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ctx    public.api_context := public.api_authorize(p_digest, 'quality:read');
  v_today  date := (now() at time zone 'Europe/Prague')::date;
  v_family bigint := case when p_property_id is not null then public.signal_place_family(p_property_id) end;
  v_b      record;
begin
  if p_theme is null then
    raise exception 'theme is required'
      using errcode = 'invalid_parameter_value', hint = 'api:invalid-request',
            detail = jsonb_build_object('name', 'theme')::text;
  end if;
  perform public.api_quality_theme_check(p_theme, 'theme');
  if p_property_id is not null and (v_family is null or not public.api_allows_property(v_ctx, v_family)
                                    or not exists (select 1 from public.properties p
                                                   where p.id = v_family and p.host_id = v_ctx.host_id)) then
    perform public.api_not_found('Property');
  end if;
  select * into v_b from public.quality_bounds(coalesce(p_window, '12m'), v_today);

  return (
    select coalesce(jsonb_agg(public.api_quality_source_json(x.src) order by x.on_day desc, x.sort_id desc),
                    '[]'::jsonb)
    from (select r.* from public.quality_theme_source_rows(v_ctx.host_id, v_family, p_theme, v_b.grain, v_b.from_day) r
          where public.api_allows_property(v_ctx, (r.src ->> 'property_id')::bigint)
            and (p_kind is null or r.src ->> 'kind' = any (p_kind))
            and (p_channel is null or r.src ->> 'channel' = any (p_channel))
            and (p_after_id is null or (r.on_day, r.sort_id) < (p_after_on, p_after_id))
          order by r.on_day desc, r.sort_id desc
          limit least(greatest(p_limit, 1), 200) + 1) x);
end;
$$;

/**
 * POST /v1/cases/{id}/decide — the office's decision on a case, through decide_property_case as the
 * key's maker: accept without a fix (a reason, a review day), dismiss (a reason), bring back into work,
 * watch longer (days). Answers the case.
 */
create function public.api_v1_decide_case(
  p_digest          text,
  p_idempotency_key text,
  p_request_hash    text,
  p_id              uuid,
  p_action          text,
  p_reason          text default null,
  p_review_on       date default null,
  p_days            integer default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ctx    public.api_context := public.api_authorize(p_digest, 'quality:decide');
  v_replay jsonb;
  v_case   public.property_cases;
begin
  if p_action is null or p_action not in ('accept', 'dismiss', 'reopen', 'extend') then
    raise exception 'action is one of accept, dismiss, reopen, extend'
      using errcode = 'invalid_parameter_value', hint = 'api:invalid-request',
            detail = jsonb_build_object('name', 'action')::text;
  end if;
  v_replay := public.api_idempotency_claim(v_ctx.key_id, p_idempotency_key, 'decideCase', p_request_hash);
  if v_replay is not null then
    return v_replay;
  end if;
  v_case := public.api_quality_case_of(v_ctx, p_id);

  perform public.api_act_as(v_ctx.owner_id);
  perform public.decide_property_case(v_case.id, p_action, p_reason::public.property_case_reason,
                                      p_review_on, p_days, null);
  return public.api_idempotency_store(v_ctx.key_id, p_idempotency_key, 200,
                                      public.api_quality_case_detail_json(v_case.id));
end;
$$;

/** POST /v1/cases/{id}/link-task — a task of the case's house linked to it by hand (it leaves any other case). */
create function public.api_v1_link_case_task(
  p_digest          text,
  p_idempotency_key text,
  p_request_hash    text,
  p_id              uuid,
  p_task_id         uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ctx    public.api_context := public.api_authorize(p_digest, 'quality:decide');
  v_replay jsonb;
  v_case   public.property_cases;
begin
  v_replay := public.api_idempotency_claim(v_ctx.key_id, p_idempotency_key, 'linkCaseTask', p_request_hash);
  if v_replay is not null then
    return v_replay;
  end if;
  v_case := public.api_quality_case_of(v_ctx, p_id);

  perform public.api_act_as(v_ctx.owner_id);
  perform public.link_property_case_problem(v_case.id, p_task_id, true);
  return public.api_idempotency_store(v_ctx.key_id, p_idempotency_key, 200,
                                      public.api_quality_case_detail_json(v_case.id));
end;
$$;

/** POST /v1/cases/{id}/unlink-task — a task taken out of the case by hand: the night never links it back. */
create function public.api_v1_unlink_case_task(
  p_digest          text,
  p_idempotency_key text,
  p_request_hash    text,
  p_id              uuid,
  p_task_id         uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ctx    public.api_context := public.api_authorize(p_digest, 'quality:decide');
  v_replay jsonb;
  v_case   public.property_cases;
begin
  v_replay := public.api_idempotency_claim(v_ctx.key_id, p_idempotency_key, 'unlinkCaseTask', p_request_hash);
  if v_replay is not null then
    return v_replay;
  end if;
  v_case := public.api_quality_case_of(v_ctx, p_id);

  perform public.api_act_as(v_ctx.owner_id);
  perform public.link_property_case_problem(v_case.id, p_task_id, false);
  return public.api_idempotency_store(v_ctx.key_id, p_idempotency_key, 200,
                                      public.api_quality_case_detail_json(v_case.id));
end;
$$;

/**
 * POST /v1/cases/{id}/tasks — a task made from a case (create_property_case_task as the key's maker):
 * on the case's house, its category and theme, linked to it. Making a task needs tasks:create as well.
 * Answers the new task's id and the case.
 */
create function public.api_v1_create_case_task(
  p_digest          text,
  p_idempotency_key text,
  p_request_hash    text,
  p_id              uuid,
  p_title           text,
  p_description     text default null,
  p_priority        text default null,
  p_category_id     uuid default null,
  p_due_on          date default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ctx      public.api_context := public.api_authorize(p_digest, 'quality:decide');
  v_replay   jsonb;
  v_case     public.property_cases;
  v_task_id  uuid := gen_random_uuid();
  v_critical boolean := p_priority = 'critical';
begin
  if not ('tasks:create' = any (v_ctx.scopes)) then
    raise exception 'API key lacks scope tasks:create'
      using errcode = 'insufficient_privilege', hint = 'api:insufficient-scope',
            detail = jsonb_build_object('required_scope', 'tasks:create')::text;
  end if;
  v_replay := public.api_idempotency_claim(v_ctx.key_id, p_idempotency_key, 'createCaseTask', p_request_hash);
  if v_replay is not null then
    return v_replay;
  end if;
  v_case := public.api_quality_case_of(v_ctx, p_id);

  perform public.api_act_as(v_ctx.owner_id);
  perform public.create_property_case_task(
    p_case_id     => v_case.id,
    p_problem_id  => v_task_id,
    p_title       => p_title,
    p_description => p_description,
    p_priority    => (case when v_critical then 'high' else coalesce(p_priority, 'normal') end)::public.problem_priority,
    p_critical    => case when v_critical then true end,
    p_category_id => p_category_id,
    p_due_on      => p_due_on);
  return public.api_idempotency_store(v_ctx.key_id, p_idempotency_key, 201,
    jsonb_build_object('task_id', v_task_id, 'case', public.api_quality_case_detail_json(v_case.id)));
end;
$$;

-- ===================================================================================== rights

-- The pure helpers and the builders are the functions' own.
revoke all on function public.quality_priority_weights() from public, anon, authenticated, service_role;
revoke all on function public.quality_theme_priority(boolean, boolean, integer, integer, boolean, boolean)
  from public, anon, authenticated, service_role;
revoke all on function public.review_score_is_top(public.signal_channel, numeric)
  from public, anon, authenticated, service_role;
revoke all on function public.quality_review_aspects(jsonb, public.property_case_area)
  from public, anon, authenticated, service_role;
revoke all on function public.quality_source_task_json(uuid) from public, anon, authenticated, service_role;
revoke all on function public.quality_source_finding(uuid, uuid, text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.quality_source_review_json(uuid, text, public.property_case_area)
  from public, anon, authenticated, service_role;
revoke all on function public.quality_source_lift(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.quality_theme_source_rows(uuid, bigint, text, text, date)
  from public, anon, authenticated, service_role;
revoke all on function public.property_case_source_rows(uuid) from public, anon, authenticated, service_role;
revoke all on function public.property_case_signal_days(uuid) from public, anon, authenticated, service_role;
revoke all on function public.quality_area_scores(uuid, date) from public, anon, authenticated, service_role;
revoke all on function public.quality_theme_board(uuid, text, bigint) from public, anon, authenticated, service_role;
revoke all on function public.api_quality_source_json(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.api_quality_case_json(uuid) from public, anon, authenticated, service_role;
revoke all on function public.api_quality_event_params(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.api_quality_case_detail_json(uuid) from public, anon, authenticated, service_role;
revoke all on function public.api_quality_place_json(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.api_quality_case_of(public.api_context, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.api_quality_theme_check(text, text) from public, anon, authenticated, service_role;

-- The panel's: the office's, each checks it (property_case_guard, quality_guard).
revoke all on function public.property_cases_overview() from public, anon;
revoke all on function public.quality_theme_sources(text, bigint, text) from public, anon;
revoke all on function public.quality_theme_places(text) from public, anon;
revoke all on function public.create_property_case_task(uuid, uuid, text, text, public.problem_priority, boolean,
                                                        uuid, date) from public, anon;
grant execute on function public.property_cases_overview() to authenticated;
grant execute on function public.quality_theme_sources(text, bigint, text) to authenticated;
grant execute on function public.quality_theme_places(text) to authenticated;
grant execute on function public.create_property_case_task(uuid, uuid, text, text, public.problem_priority, boolean,
                                                           uuid, date) to authenticated;

-- The operations are the Edge Function's (service_role), as every api_v1_* function (20261028100000).
revoke all on function public.api_v1_list_cases(text, bigint, text, text[], boolean, text, boolean, timestamptz,
                                                uuid, integer) from public, anon, authenticated;
revoke all on function public.api_v1_get_case(text, uuid) from public, anon, authenticated;
revoke all on function public.api_v1_list_case_sources(text, uuid, text[], text[]) from public, anon, authenticated;
revoke all on function public.api_v1_list_quality_themes(text, text, bigint) from public, anon, authenticated;
revoke all on function public.api_v1_list_quality_sources(text, text, bigint, text, text[], text[], date, text,
                                                          integer) from public, anon, authenticated;
revoke all on function public.api_v1_decide_case(text, text, text, uuid, text, text, date, integer)
  from public, anon, authenticated;
revoke all on function public.api_v1_link_case_task(text, text, text, uuid, uuid) from public, anon, authenticated;
revoke all on function public.api_v1_unlink_case_task(text, text, text, uuid, uuid) from public, anon, authenticated;
revoke all on function public.api_v1_create_case_task(text, text, text, uuid, text, text, text, uuid, date)
  from public, anon, authenticated;
grant execute on function public.api_v1_list_cases(text, bigint, text, text[], boolean, text, boolean, timestamptz,
                                                   uuid, integer) to service_role;
grant execute on function public.api_v1_get_case(text, uuid) to service_role;
grant execute on function public.api_v1_list_case_sources(text, uuid, text[], text[]) to service_role;
grant execute on function public.api_v1_list_quality_themes(text, text, bigint) to service_role;
grant execute on function public.api_v1_list_quality_sources(text, text, bigint, text, text[], text[], date, text,
                                                             integer) to service_role;
grant execute on function public.api_v1_decide_case(text, text, text, uuid, text, text, date, integer) to service_role;
grant execute on function public.api_v1_link_case_task(text, text, text, uuid, uuid) to service_role;
grant execute on function public.api_v1_unlink_case_task(text, text, text, uuid, uuid) to service_role;
grant execute on function public.api_v1_create_case_task(text, text, text, uuid, text, text, text, uuid, date)
  to service_role;
