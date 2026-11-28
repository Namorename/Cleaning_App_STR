-- Post-push check of the cases (docs/rollout/property-cases-1128.md). READ ONLY, one statement,
-- catalog and counts only. Run after each db push of the stage, with no question to the owner:
--
--   node scripts/cloud-read.mjs docs/rollout/property_cases_postpush.sql
--
-- Grants come from pg_class.relacl / pg_proc.proacl (aclexplode), never information_schema: under
-- the read-only role it shows nothing and the check would pass while checking nothing.
-- Expected, label by label — see the plan, «Проверка после push».
with fn(name) as (
  values ('decide_property_case'), ('guest_signals_link_cleaning'), ('link_property_case_problem'),
         ('link_review_cleaning'), ('property_case_area'), ('property_case_area_aspects'),
         ('property_case_day'), ('property_case_detail'), ('property_case_event'),
         ('property_case_guard'), ('property_case_level'), ('property_case_on_problem'),
         ('property_case_on_step'), ('property_case_problem_key'), ('property_case_refresh'),
         ('property_case_row'), ('property_case_rules'), ('property_case_same_item'),
         ('property_case_stays'), ('property_case_stuck'), ('property_case_take'),
         ('property_case_units'), ('property_case_watch_plan'), ('property_case_work'),
         ('property_cases_of_place'), ('property_cases_problem_trigger'),
         ('property_cases_problems_trigger'), ('property_cases_start'),
         ('property_cases_steps_trigger'), ('property_cases_sweep'), ('property_cases_tasks_trigger'),
         ('refresh_review_cleaning_links'), ('review_score_is_bad')
),
procs as (
  select p.oid, p.proname, n.nspname, p.prosecdef, p.proacl, p.prosrc, p.proconfig
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where (n.nspname = 'public' and p.proname in (select name from fn))
     or (n.nspname = 'raw' and p.proname = 'purge_guest_data')
),
proc_grants as (
  select p.proname, a.grantee, a.privilege_type
  from procs p, aclexplode(p.proacl) a
),
tbl(name) as (
  values ('property_cases'), ('property_case_events'), ('property_case_links'), ('review_cleaning_links')
),
tbl_grants as (
  select c.relname, a.grantee, string_agg(a.privilege_type, ',' order by a.privilege_type) as privs
  from pg_class c join pg_namespace n on n.oid = c.relnamespace, aclexplode(c.relacl) a
  where n.nspname = 'public' and c.relname in (select name from tbl)
  group by 1, 2
)
select jsonb_build_object(
  'head', (select max(version) from supabase_migrations.schema_migrations),
  'functions', (select jsonb_object_agg(p.nspname || '.' || p.proname, jsonb_build_object(
                  'md5', left(md5(p.prosrc), 8),
                  'definer', p.prosecdef,
                  'config', p.proconfig,
                  'exec', (select coalesce(jsonb_agg(distinct case g.grantee when 0 then 'PUBLIC'
                                                      else g.grantee::regrole::text end), '[]'::jsonb)
                           from proc_grants g where g.proname = p.proname and g.privilege_type = 'EXECUTE')))
                from procs p),
  'function_count', (select count(*) from procs),
  'tables', (select jsonb_object_agg(t.name, jsonb_build_object(
               'rls', (select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
                       where n.nspname = 'public' and c.relname = t.name),
               'policies', (select coalesce(jsonb_agg(p.policyname order by p.policyname), '[]'::jsonb)
                            from pg_policies p where p.schemaname = 'public' and p.tablename = t.name),
               'anon', (select g.privs from tbl_grants g where g.relname = t.name
                        and g.grantee = 'anon'::regrole),
               'authenticated', (select g.privs from tbl_grants g where g.relname = t.name
                                 and g.grantee = 'authenticated'::regrole),
               'public', (select g.privs from tbl_grants g where g.relname = t.name and g.grantee = 0)))
             from tbl t),
  'triggers', (select coalesce(jsonb_agg(c.relname || '.' || t.tgname order by c.relname, t.tgname), '[]'::jsonb)
               from pg_trigger t join pg_class c on c.oid = t.tgrelid
               where not t.tgisinternal
                 and t.tgname in ('problems_property_case', 'problem_themes_property_case',
                                  'tasks_property_case', 'resolution_plan_steps_property_case',
                                  'guest_signals_link_cleaning')),
  'cron', (select coalesce(jsonb_agg(jsonb_build_object('job', j.jobname, 'schedule', j.schedule,
                                                        'active', j.active, 'user', j.username)
                                     order by j.jobname), '[]'::jsonb)
           from cron.job j
           where j.jobname in ('refresh-property-cases', 'refresh-property-quality', 'purge-guest-data')),
  'dormant', jsonb_build_object(
               'started', (select count(*) from public.hosts h where h.property_cases_since is not null),
               'cases', (select count(*) from public.property_cases),
               'links_made', (select count(*) from public.review_cleaning_links)),
  'links_by_kind', (select coalesce(jsonb_object_agg(x.link_kind, x.n), '{}'::jsonb)
                    from (select l.link_kind, count(*) as n from public.review_cleaning_links l group by 1) x),
  'cases_by_state', (select coalesce(jsonb_object_agg(x.state, x.n), '{}'::jsonb)
                     from (select c.state, count(*) as n from public.property_cases c group by 1) x)
) as result;
