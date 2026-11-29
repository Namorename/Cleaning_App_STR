-- ROLLBACK of 20261128130000_property_cases (the cases of «Качество объектов», stage 1).
-- Only on the owner's word; never 03:00–04:40 UTC. Then:
--   npx supabase migration repair --status reverted 20261128130000 --linked
-- Takes away everything the migration made: the night job, the triggers on tasks, task themes,
-- repairs and plan steps, the functions, the three tables (their rows with them) and the enums,
-- and hosts.property_cases_since. Nothing else is touched: the tasks, their themes, the plans and
-- the labels stay as they were. Run the panel's revert first (it reads these functions).
-- One statement (a DO block) so `db query --linked` takes it whole.
do $$
begin
  perform set_config('lock_timeout', '3s', true);
  if to_regclass('public.property_cases') is null then
    raise exception 'Migration 20261128130000 is not in this database: nothing to roll back';
  end if;
  -- 20261129120000 reads these functions and tables: it goes first.
  if to_regprocedure('public.property_cases_overview()') is not null then
    raise exception 'Roll back 20261129120000 first (docs/one-off-writes/property-case-sources-rollback.sql)';
  end if;

  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'refresh-property-cases';

  drop trigger if exists problems_property_case on public.problems;
  drop trigger if exists problem_themes_property_case on public.problem_themes;
  drop trigger if exists tasks_property_case on public.tasks;
  drop trigger if exists resolution_plan_steps_property_case on public.resolution_plan_steps;

  drop function if exists public.link_property_case_problem(uuid, uuid, boolean);
  drop function if exists public.decide_property_case(uuid, text, public.property_case_reason, date, integer, text);
  drop function if exists public.property_case_detail(uuid);
  drop function if exists public.property_cases_of_place(bigint);
  drop function if exists public.property_case_row(uuid);
  drop function if exists public.property_case_guard();
  drop function if exists public.property_case_stuck(uuid);
  drop function if exists public.property_cases_steps_trigger();
  drop function if exists public.property_cases_tasks_trigger();
  drop function if exists public.property_cases_problems_trigger();
  drop function if exists public.property_cases_problem_trigger();
  drop function if exists public.property_case_on_step(uuid);
  drop function if exists public.property_case_on_problem(uuid);
  drop function if exists public.property_cases_start(uuid);
  drop function if exists public.property_cases_sweep(uuid, boolean);
  drop function if exists public.property_case_take(uuid, bigint, text, uuid, boolean, date);
  drop function if exists public.property_case_level(uuid);
  drop function if exists public.property_case_same_item(uuid, bigint, uuid);
  drop function if exists public.property_case_refresh(uuid, timestamptz, boolean);
  drop function if exists public.property_case_event(uuid, public.property_case_event_kind, timestamptz, uuid, boolean, jsonb);
  drop function if exists public.property_case_stays(uuid, bigint, date, date);
  drop function if exists public.property_case_work(uuid, timestamptz, timestamptz);
  drop function if exists public.property_case_day(timestamptz);
  drop function if exists public.property_case_units(uuid, bigint, text, uuid, date);
  drop function if exists public.property_case_problem_key(uuid);
  drop function if exists public.property_case_watch_plan(public.property_case_area, boolean, boolean, boolean, boolean);
  drop function if exists public.property_case_area_aspects(public.property_case_area);
  drop function if exists public.property_case_area(text);
  drop function if exists public.property_case_rules();

  drop table if exists public.property_case_links;
  drop table if exists public.property_case_events;
  drop table if exists public.property_cases;

  drop type if exists public.property_case_reason;
  drop type if exists public.property_case_event_kind;
  drop type if exists public.property_case_area;
  drop type if exists public.property_case_state;

  alter table public.hosts drop column if exists property_cases_since;
end;
$$;
