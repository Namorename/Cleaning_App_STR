-- ROLLBACK of 20261129120000_property_case_sources (docs/rollout/property-cases-1128.md, «Откат»).
-- By the owner's word only, after the panel and the api and mcp functions are back on the code that
-- does not call it; not in the window 03:00–04:40 UTC.
--
--   npx supabase db query --linked -f docs/one-off-writes/property-case-sources-rollback.sql
--   npx supabase migration repair --status reverted 20261129120000 --linked
--
-- Drops what the migration added — the sources, the portfolio's theme, the overview of the cases, a
-- task from a case, the API's nine operations and their helpers — takes the two scopes out of the
-- registry and of every key, and gives property_case_row and property_case_detail back the bodies of
-- 20261128130000. No table, no row of a case, a task or a review is touched. Generated from the two
-- migrations; a second run says there is nothing to roll back. One statement (a DO block): one
-- «db query --linked» takes it whole.
do $rollback$
begin
  perform set_config('lock_timeout', '3s', true);
  if to_regprocedure('public.property_cases_overview()') is null then
    raise exception 'Migration 20261129120000 is not in this database: nothing to roll back';
  end if;

-- The keys lose the two scopes, then the registry does.
update public.api_keys k
set scopes = array(select s from unnest(k.scopes) s where s not in ('quality:read', 'quality:decide'))
where k.scopes && array['quality:read', 'quality:decide'];
delete from public.api_scopes where id in ('quality:read', 'quality:decide');

drop function public.quality_priority_weights();
drop function public.quality_theme_priority(boolean, boolean, integer, integer, boolean, boolean);
drop function public.review_score_is_top(public.signal_channel, numeric);
drop function public.quality_review_aspects(jsonb, public.property_case_area);
drop function public.quality_source_task_json(uuid);
drop function public.quality_source_finding(uuid, uuid, text, text);
drop function public.quality_source_review_json(uuid, text, public.property_case_area);
drop function public.quality_source_lift(jsonb);
drop function public.quality_theme_source_rows(uuid, bigint, text, text, date);
drop function public.property_case_source_rows(uuid);
drop function public.property_case_signal_days(uuid);
drop function public.property_cases_overview();
drop function public.quality_theme_sources(text, bigint, text);
drop function public.quality_area_scores(uuid, date);
drop function public.quality_theme_board(uuid, text, bigint);
drop function public.quality_theme_places(text);
drop function public.create_property_case_task(uuid, uuid, text, text, public.problem_priority, boolean, uuid, date);
drop function public.api_quality_source_json(jsonb);
drop function public.api_quality_case_json(uuid);
drop function public.api_quality_event_params(jsonb);
drop function public.api_quality_case_detail_json(uuid);
drop function public.api_quality_place_json(jsonb);
drop function public.api_quality_case_of(public.api_context, uuid);
drop function public.api_quality_theme_check(text, text);
drop function public.api_v1_list_cases(text, bigint, text, text[], boolean, text, boolean, timestamptz, uuid, integer);
drop function public.api_v1_get_case(text, uuid);
drop function public.api_v1_list_case_sources(text, uuid, text[], text[]);
drop function public.api_v1_list_quality_themes(text, text, bigint);
drop function public.api_v1_list_quality_sources(text, text, bigint, text, text[], text[], date, text, integer);
drop function public.api_v1_decide_case(text, text, text, uuid, text, text, date, integer);
drop function public.api_v1_link_case_task(text, text, text, uuid, uuid);
drop function public.api_v1_unlink_case_task(text, text, text, uuid, uuid);
drop function public.api_v1_create_case_task(text, text, text, uuid, text, text, text, uuid, date);

-- The bodies of 20261128130000.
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
end
$rollback$;
