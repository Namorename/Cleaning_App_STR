-- READ ONLY, one statement: the shape of the cases stage in a database, before or after its three
-- migrations (docs/rollout/property-cases-1128.md). Works on either side: it names no new object
-- directly. Catalog only, no rows. Rights: anon, authenticated and PUBLIC only (service_role
-- differs between the hosted and the local stack by default privileges; it is no client).
--
--   node scripts/cloud-read.mjs docs/rollout/property_cases_shape.sql
--
-- «before» (the cloud's head 20261126160000): purge b052eb13, every other field empty or false.
-- «after»: the fields the rehearsal (rehearsal-property-cases-1128.mjs) holds as AFTER.
select json_build_object(
  'head', (select max(version) from supabase_migrations.schema_migrations),
  'purge', (select left(md5(p.prosrc), 8) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'raw' and p.proname = 'purge_guest_data'),
  'functions', (select coalesce(string_agg(
                  p.proname || ' ' || left(md5(p.prosrc), 8) || ' ' || p.prosecdef || ' ' ||
                  coalesce((select string_agg(g.who, ',' order by g.who)
                            from (select case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end as who
                                  from aclexplode(p.proacl) a
                                  where a.privilege_type = 'EXECUTE'
                                    and a.grantee in (0, 'anon'::regrole, 'authenticated'::regrole)) g), '-'),
                  '; ' order by p.proname), '')
                from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                where n.nspname = 'public'
                  and (p.proname like 'property\_case%' or p.proname in (
                         'decide_property_case', 'link_property_case_problem', 'link_review_cleaning',
                         'refresh_review_cleaning_links', 'review_score_is_bad', 'guest_signals_link_cleaning'))),
  'tables', (select coalesce(string_agg(
               c.relname || ' ' || c.relrowsecurity || ' ' ||
               coalesce((select string_agg(g.what, ',' order by g.what)
                         from (select (case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end)
                                      || ':' || a.privilege_type as what
                               from aclexplode(c.relacl) a
                               where a.grantee in (0, 'anon'::regrole, 'authenticated'::regrole)) g), '-') || ' ' ||
               (select count(*) from pg_policies pp where pp.schemaname = 'public' and pp.tablename = c.relname),
               '; ' order by c.relname), '')
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and c.relkind = 'r'
               and c.relname in ('property_cases', 'property_case_events', 'property_case_links',
                                 'review_cleaning_links')),
  'types', (select coalesce(string_agg(t.typname, ',' order by t.typname), '')
            from pg_type t join pg_namespace n on n.oid = t.typnamespace
            where n.nspname = 'public' and t.typtype = 'e'
              and (t.typname like 'property\_case%' or t.typname = 'review_cleaning_link_kind')),
  'triggers', (select coalesce(string_agg(c.relname || '.' || t.tgname, ',' order by c.relname, t.tgname), '')
               from pg_trigger t join pg_class c on c.oid = t.tgrelid
               where not t.tgisinternal
                 and (t.tgname like '%property\_case' or t.tgname = 'guest_signals_link_cleaning')),
  'cron', (select coalesce(string_agg(j.jobname || ' ' || j.schedule, ',' order by j.jobname), '')
           from cron.job j where j.jobname = 'refresh-property-cases'),
  -- 20261129120000: the sources, the portfolio's theme, a task from a case and API v1 (the functions
  -- named property_case% are in 'functions' above).
  'sources', (select coalesce(string_agg(
                p.proname || ' ' || left(md5(p.prosrc), 8) || ' ' || p.prosecdef || ' ' ||
                coalesce((select string_agg(g.who, ',' order by g.who)
                          from (select case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end as who
                                from aclexplode(p.proacl) a
                                where a.privilege_type = 'EXECUTE'
                                  and a.grantee in (0, 'anon'::regrole, 'authenticated'::regrole)) g), '-'),
                '; ' order by p.proname), '')
              from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in (
                  'quality_priority_weights', 'quality_theme_priority', 'review_score_is_top',
                  'quality_review_aspects', 'quality_source_task_json', 'quality_source_finding',
                  'quality_source_review_json', 'quality_source_lift', 'quality_theme_source_rows',
                  'quality_theme_sources', 'quality_area_scores', 'quality_theme_board', 'quality_theme_places',
                  'create_property_case_task', 'api_quality_source_json', 'api_quality_case_json',
                  'api_quality_case_detail_json', 'api_quality_event_params', 'api_quality_place_json', 'api_quality_case_of',
                  'api_quality_theme_check', 'api_v1_list_cases', 'api_v1_get_case', 'api_v1_list_case_sources',
                  'api_v1_list_quality_themes', 'api_v1_list_quality_sources', 'api_v1_decide_case',
                  'api_v1_link_case_task', 'api_v1_unlink_case_task', 'api_v1_create_case_task')),
  'scopes', (select coalesce(string_agg(s.id || ' ' || s.action || ' ' || s.operator, ',' order by s.id), '')
             from public.api_scopes s where s.scope_group = 'quality'),
  'hosts_column', exists (select 1 from pg_attribute a
                          where a.attrelid = 'public.hosts'::regclass and a.attname = 'property_cases_since'
                            and not a.attisdropped)
) as shape;
