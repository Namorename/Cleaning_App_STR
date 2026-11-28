-- Table privileges of the client roles, stated once for every relation.
-- Run: npm run test:rls
-- Runs inside a transaction and rolls back — the database stays clean.
--
-- What is being protected: row level security filters rows inside the
-- privileges a role holds, and two of the privileges the platform hands out
-- by default are not subject to it at all — TRUNCATE empties a table whatever
-- the policies say, and TRIGGER lets a role attach code to someone else's
-- writes. Both were found on `authenticated` in the cloud on 2026-09-07,
-- on every table older than F16, because hosted Supabase grants the whole
-- set to new tables through default privileges and a `grant select` does not
-- take anything back.
--
-- This suite is the matrix: each relation in `public` names exactly what
-- `authenticated` may do with it, `anon` may do nothing, and the default
-- privileges no longer hand anything to either. A relation missing from the
-- matrix fails the suite on purpose — a new table is not done until someone
-- has decided its grants here.
begin;

create or replace function pg_temp.check(label text, got anyelement, want anyelement)
returns void language plpgsql as $$
begin
  if got is distinct from want then
    raise exception 'FAIL % — got %, want %', label, got, want;
  end if;
  raise notice 'ok  %', label;
end $$;

-- ---------- what authenticated is meant to have ----------
--
-- Full DML only where a policy lets a manager write the table directly;
-- everything written through RPC (task steps, checklists, templates) and the
-- company row are read-only. The view is read-only by nature.
create temp table wanted (relation text primary key, privs text not null);
insert into wanted values
  -- Everything a person says is written through send_message, so the
  -- tables themselves are read-only to a client. A thread is opened by
  -- open_thread and its tail is kept by a trigger; a read marker moves
  -- only forward, and only through mark_thread_read.
  ('chat_threads',         'SELECT'),
  ('chat_messages',        'SELECT'),
  ('chat_reads',           'SELECT'),
  ('profiles',             'DELETE,INSERT,SELECT,UPDATE'),
  ('properties',           'DELETE,INSERT,SELECT,UPDATE'),
  ('reservations',         'DELETE,INSERT,SELECT,UPDATE'),
  -- Written by the sync alone: the rows copy what Hostaway said about
  -- which room a booking took, and a hand-edit would be overwritten in
  -- the night.
  ('reservation_units',    'SELECT'),
  ('property_cleaners',    'DELETE,INSERT,SELECT,UPDATE'),
  -- The office's note on a property: the panel writes it directly, and only
  -- a manager of the property's company passes the policy.
  ('property_internal_notes', 'DELETE,INSERT,SELECT,UPDATE'),
  ('tasks',                'DELETE,INSERT,SELECT,UPDATE'),
  ('hosts',                'SELECT'),
  ('workflow_templates',   'SELECT'),
  ('workflow_steps',       'SELECT'),
  ('task_steps',           'SELECT'),
  ('checklist_modules',    'SELECT'),
  ('checklist_items',      'SELECT'),
  ('task_media',           'SELECT'),
  ('problems',             'SELECT'),
  -- The catalogue a cleaner picks a task's category from (20261115100000):
  -- read by the staff, written by no client — a one-off script loads it.
  ('problem_categories',   'SELECT'),
  -- Guest signals and what was found in them (20261030110000): the jobs
  -- write through ingest_guest_reviews and apply_signal_findings, the office
  -- through approve/reject/add_signal_finding, mark_signal_false_positive
  -- and update_signal_settings. The verdicts are written by those levers and
  -- read by no screen yet.
  ('guest_signals',        'SELECT'),
  ('signal_findings',      'SELECT'),
  ('signal_settings',      'SELECT'),
  ('signal_feedback',      ''),
  -- Property quality (20261106120000): the jobs write, and the panel reads
  -- through quality_overview and quality_place, which check the role.
  ('issue_themes',         ''),
  ('issue_theme_words',    ''),
  ('issue_facts',          ''),
  ('problem_themes',       ''),
  ('property_month_stats', ''),
  ('quality_area_members', ''),
  -- Plans of resolution (20261110220000): the panel reads and writes through functions that
  -- check the role, and what a launch makes lives in its own tables.
  ('resolution_plans',      ''),
  ('resolution_plan_steps', ''),
  -- The history of a task (20261003140000): triggers write it, the manager
  -- and the head technician read it, nobody edits it.
  ('problem_events',       'SELECT'),
  -- What the office adds to a task (20261126100000): written through the media RPCs and
  -- resolve_problem, read by whoever reads the task.
  ('problem_additions',    'SELECT'),
  -- The history of a cleaning (20261015100000): triggers write it, the
  -- manager reads it, nobody edits it.
  ('task_events',          'SELECT'),
  -- Who did a cleaning and who closed it, and the workers named afterwards
  -- (20261106125500): triggers and RPCs write them, the manager reads them.
  ('task_closings',        'SELECT'),
  ('closing_marks',        'SELECT'),
  -- The words of a cancel or a hand-back of a cleaning (20261118120000):
  -- cancel_cleaning and hand_back_cleaning write them, the manager reads them.
  ('task_off_notes',       'SELECT'),
  -- Manager boards (20261118200000): the office reads them; the board's owner
  -- and an admin write through save_manager_board, save_manager_card and the
  -- other board functions, which also write the journal's system lines.
  ('manager_boards',        'SELECT'),
  ('manager_board_cards',   'SELECT'),
  ('manager_board_steps',   'SELECT'),
  ('manager_board_entries', 'SELECT'),
  -- A board's own columns (20261126120000): read by whoever sees the board or holds a card on
  -- it; written by its owner and an admin through the column functions. The transfers of boards:
  -- the server's alone (transfer_manager_board writes, send-push never reads them).
  ('manager_board_columns',   'SELECT'),
  ('manager_board_transfers', ''),
  -- The knowledge base (20261030100000): the managers and the head
  -- technician write through save_kb_article, set_kb_article_status and
  -- restore_kb_revision; the versions are kept by triggers.
  ('kb_articles',             'SELECT'),
  ('kb_article_targets',      'SELECT'),
  ('kb_article_translations', 'SELECT'),
  ('kb_article_revisions',    'SELECT'),
  ('supply_requests',      'SELECT'),
  ('supply_request_items', 'SELECT'),
  ('supply_catalog_items',  'SELECT'),
  ('expired_tasks_review', 'SELECT'),
  ('report_properties',    'SELECT'),
  -- The address of each phone. A client holds nothing on it, not even SELECT:
  -- the tokens of other people's phones are not hers to read, and her own is
  -- written by register_push_token/unregister_push_token.
  ('push_tokens',          ''),
  -- The public API (20261028100000): keys, their journal, the request log,
  -- rate windows and idempotency keys are the API functions' alone. The panel
  -- reaches keys through list_api_keys/update_api_key/revoke_api_key.
  ('api_scopes',           ''),
  ('api_keys',             ''),
  ('api_key_events',       ''),
  ('api_request_log',      ''),
  ('api_rate_windows',     ''),
  ('api_idempotency',      ''),
  -- MCP sign-in by OAuth (20261109120000): clients, codes and tokens are the
  -- database functions' alone; the consent page calls oauth_authorize.
  ('oauth_clients',        ''),
  ('oauth_codes',          ''),
  ('oauth_tokens',         ''),
  -- Which pushes a person switched off: she reads her own row for the settings
  -- screen and writes it through set_push_preference.
  ('push_preferences',     'SELECT'),
  -- A person's own order of the board tabs (20261126160000): she reads and writes her own row
  -- and no other — RLS on auth.uid(); no DELETE (an empty order is the default one).
  ('board_tab_orders',     'INSERT,SELECT,UPDATE'),
  -- The cases of «Качество объектов» (20261128130000): the office reads its company's; every write
  -- goes through the case functions.
  ('property_cases',       'SELECT'),
  ('property_case_events', 'SELECT'),
  ('property_case_links',  'SELECT'),
  -- A review's link to the cleaning before its stay (20261128120000): managers and admins read it
  -- (RLS is_full_manager); made by the intake trigger only.
  ('review_cleaning_links', 'SELECT');

create temp table actual as
select grantee, table_name as relation,
       string_agg(privilege_type, ',' order by privilege_type) as privs
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated')
group by grantee, table_name;

-- ---------- every relation is accounted for ----------
select pg_temp.check('every relation in public has a row in the matrix',
  (select coalesce(string_agg(c.relname, ', ' order by c.relname), '')
   from pg_class c
   where c.relnamespace = 'public'::regnamespace
     and c.relkind in ('r', 'p', 'v', 'm')
     and c.relname not in (select relation from wanted)),
  '');

select pg_temp.check('and the matrix names no relation that is gone',
  (select coalesce(string_agg(w.relation, ', ' order by w.relation), '')
   from wanted w
   where to_regclass('public.' || w.relation) is null),
  '');

-- ---------- authenticated: exactly the matrix ----------
select pg_temp.check('authenticated holds nothing beyond the matrix',
  (select coalesce(string_agg(a.relation || ' ' || a.privs, '; ' order by a.relation), '')
   from actual a
   left join wanted w on w.relation = a.relation
   where a.grantee = 'authenticated' and a.privs is distinct from w.privs),
  '');

-- An empty entry means "nothing at all": such a relation has no row in
-- `actual`, and that is the point.
select pg_temp.check('and nothing short of it',
  (select coalesce(string_agg(w.relation, ', ' order by w.relation), '')
   from wanted w
   left join actual a on a.relation = w.relation and a.grantee = 'authenticated'
   where a.privs is null and w.privs <> ''),
  '');

select pg_temp.check('a relation meant to be closed holds nothing',
  (select coalesce(string_agg(w.relation, ', ' order by w.relation), '')
   from wanted w
   where w.privs = ''
     and exists (select 1 from information_schema.role_table_grants g
                 where g.table_schema = 'public' and g.table_name = w.relation
                   and g.grantee = 'authenticated')),
  '');

select pg_temp.check('TRUNCATE is off every table',
  (select count(*)::int from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'TRUNCATE')),
  0);

select pg_temp.check('TRIGGER is off every table',
  (select count(*)::int from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'TRIGGER')),
  0);

-- ---------- anon: nothing at all ----------
select pg_temp.check('anon holds no table privilege',
  (select coalesce(string_agg(a.relation, ', ' order by a.relation), '')
   from actual a where a.grantee = 'anon'),
  '');

-- ---------- default privileges: the next table starts empty ----------
--
-- Migrations run as `postgres`, so it is the defaults of that role that decide
-- what a freshly created table carries. Read pg_default_acl directly: the
-- information_schema has no view of it.
select pg_temp.check('postgres hands new tables to neither client role',
  (select coalesce(string_agg(distinct g.grantee::regrole::text, ', '), '')
   from pg_default_acl d
   cross join lateral aclexplode(d.defaclacl) g
   where d.defaclrole = 'postgres'::regrole
     and d.defaclnamespace = 'public'::regnamespace
     and d.defaclobjtype = 'r'
     and g.grantee in ('anon'::regrole, 'authenticated'::regrole)),
  '');

-- Sequences and functions too (20260926100000). A sequence behind an identity
-- column is created with the table and carries the sequence defaults, which
-- 20260907150000 left open to authenticated. Functions are subtler: a
-- per-schema default can only ADD to the global one, and the global one hands
-- EXECUTE to PUBLIC unless an entry without a schema says otherwise — so the
-- check reads both the entry for public and the global entry (namespace 0),
-- and PUBLIC is grantee 0.
select pg_temp.check('no postgres default in public or global hands r, S or f to PUBLIC or anon',
  (select coalesce(string_agg(distinct d.defaclobjtype::text || ' '
            || case when g.grantee = 0 then 'PUBLIC' else g.grantee::regrole::text end, ', '), '')
   from pg_default_acl d
   cross join lateral aclexplode(d.defaclacl) g
   where d.defaclrole = 'postgres'::regrole
     and d.defaclnamespace in (0, 'public'::regnamespace)
     and d.defaclobjtype in ('r', 'S', 'f')
     and g.grantee in (0, 'anon'::regrole)),
  '');

select pg_temp.check('nor hands sequences to authenticated',
  (select coalesce(string_agg(distinct g.privilege_type, ', '), '')
   from pg_default_acl d
   cross join lateral aclexplode(d.defaclacl) g
   where d.defaclrole = 'postgres'::regrole
     and d.defaclnamespace in (0, 'public'::regnamespace)
     and d.defaclobjtype = 'S'
     and g.grantee = 'authenticated'::regrole),
  '');

select pg_temp.check('a global entry takes the built-in PUBLIC execute off new functions',
  (select count(*)::int from pg_default_acl d
   where d.defaclrole = 'postgres'::regrole
     and d.defaclnamespace = 0
     and d.defaclobjtype = 'f'
     and not exists (select 1 from aclexplode(d.defaclacl) g where g.grantee = 0)),
  1);

-- The catalog says what was written down; these say what the next object
-- actually gets. Created as postgres, as a migration would, and rolled back
-- with the rest of the suite.
create sequence public.grants_probe_seq;
create function public.grants_probe_fn() returns integer language sql as 'select 1';

select pg_temp.check('a new sequence is usable by neither client role',
  (select coalesce(string_agg(r || ' ' || p, ', ' order by r, p), '')
   from unnest(array['anon', 'authenticated']) r
   cross join unnest(array['USAGE', 'SELECT', 'UPDATE']) p
   where has_sequence_privilege(r, 'public.grants_probe_seq', p)),
  '');
select pg_temp.check('a new function is not executable by anon',
  has_function_privilege('anon', 'public.grants_probe_fn()', 'execute'), false);
select pg_temp.check('nor by PUBLIC',
  (select count(*)::int
   from pg_proc p
   cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) g
   where p.oid = 'public.grants_probe_fn()'::regprocedure and g.grantee = 0),
  0);
select pg_temp.check('but is by authenticated and service_role, as before',
  has_function_privilege('authenticated', 'public.grants_probe_fn()', 'execute')
    and has_function_privilege('service_role', 'public.grants_probe_fn()', 'execute'),
  true);

drop function public.grants_probe_fn();
drop sequence public.grants_probe_seq;

-- ---------- functions: nothing in public is anon's to call, but one ----------
--
-- anon holds USAGE on public, so every function PUBLIC may execute is an
-- /rpc/<name> endpoint for anyone holding the publishable key. The functions
-- that are members of an extension are the extension's to govern and are left
-- out; the application's own must each have said who may call them.
--
-- One is anon's by design (owner's words of 2026-10-11, 00:40 and 2026-10-12):
-- a phone that signed out without signal lets go of its push token with no
-- session left (20261011100000_push_release, supabase/tests/push_release.sql).
-- It is named by its exact signature: another overload, or anything else
-- here, is a leak.
select pg_temp.check('no function of ours in public is executable by anon but the release',
  (select coalesce(string_agg(p.oid::regprocedure::text, ', ' order by 1), '')
   from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and not exists (select 1 from pg_depend d
                     where d.classid = 'pg_proc'::regclass and d.objid = p.oid
                       and d.deptype = 'e')
     and has_function_privilege('anon', p.oid, 'EXECUTE')),
  'release_push_token(text,uuid)');

select pg_temp.check('none carries PUBLIC in its ACL, written or built in',
  (select coalesce(string_agg(p.oid::regprocedure::text, ', ' order by 1), '')
   from pg_proc p
   cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) g
   where p.pronamespace = 'public'::regnamespace
     and not exists (select 1 from pg_depend d
                     where d.classid = 'pg_proc'::regclass and d.objid = p.oid
                       and d.deptype = 'e')
     and g.grantee = 0),
  '');

-- What PUBLIC used to give, the two roles that need it still hold: the RLS
-- helpers run as the caller inside every policy, and the threshold inside the
-- generated column tasks.is_short_measurement, computed by whoever writes the row.
select pg_temp.check('the helpers PUBLIC used to reach stay with authenticated and service_role',
  (select coalesce(string_agg(r || ' ' || f, ', ' order by r, f), '')
   from unnest(array['authenticated', 'service_role']) r
   cross join unnest(array['public.is_manager()', 'public.auth_role()',
                           'public.is_active_user()', 'public.short_cleaning_threshold()']) f
   where not has_function_privilege(r, f, 'EXECUTE')),
  '');

-- The head technician's helpers run as the caller inside the policies on
-- problems, tasks, task_steps, task_media and properties (20261003120000):
-- without EXECUTE every reader of those tables would be refused, not filtered.
select pg_temp.check('the head technician''s policy helpers are callable by every reader',
  (select coalesce(string_agg(r || ' ' || f, ', ' order by r, f), '')
   from unnest(array['authenticated', 'service_role']) r
   cross join unnest(array['public.is_head_tech()', 'public.head_tech_property_ids()']) f
   where not has_function_privilege(r, f, 'EXECUTE')),
  '');

-- What lets his dispatch through the guards on tasks (20261003130000) runs
-- inside definer functions only; a client has no business calling it.
select pg_temp.check('the dispatch internals are no client''s to call',
  (select coalesce(string_agg(r || ' ' || f, ', ' order by r, f), '')
   from unnest(array['anon', 'authenticated']) r
   cross join unnest(array['public.head_tech_dispatching()', 'public.problem_for_dispatch(uuid)',
                           'public.problem_for_manager(uuid)',
                           'public.guard_link_role()', 'public.guard_tech_role_change()']) f
   where has_function_privilege(r, f, 'EXECUTE')),
  '');

-- ---------- raw: closed to clients as a whole ----------
--
-- raw holds what no client may read: the Hostaway payloads with guest names
-- and phones, and the generator's run trace (20260923120000). It is closed by
-- 20260824190000_helpers.sql and nothing else said so until now -- the matrix
-- above looks at public only.
--
-- The checks ask what a client role can actually DO, through the has_*
-- functions, rather than reading ACL arrays: those resolve PUBLIC, role
-- membership, column grants and built-in defaults (a new function is
-- executable by PUBLIC without any ACL entry saying so), where the arrays show
-- only what was written down. The schema is the first gate; the objects
-- behind it are checked too, so that opening the schema one day does not
-- expose whatever sits underneath. And raw has two doors that bypass the
-- schema gate altogether, both running with their owner's rights: a function
-- that reads raw, and a view built on it. Neither may be callable by a client.
select pg_temp.check('neither client role may enter schema raw',
  (select coalesce(string_agg(r || ' ' || p, ', ' order by r, p), '')
   from unnest(array['anon', 'authenticated']) r
   cross join unnest(array['USAGE', 'CREATE']) p
   where has_schema_privilege(r, 'raw', p)),
  '');

select pg_temp.check('no object in raw is usable by a client role, schema aside',
  (select coalesce(string_agg(x, ', ' order by x), '')
   from (
     select r || ' ' || c.relname as x
     from pg_class c cross join unnest(array['anon', 'authenticated']) r
     where c.relnamespace = 'raw'::regnamespace
       and c.relkind in ('r', 'p', 'v', 'm', 'f')
       and (has_table_privilege(r, c.oid,
              'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
            or has_any_column_privilege(r, c.oid, 'SELECT,INSERT,UPDATE,REFERENCES'))
     union all
     select r || ' ' || c.relname
     from pg_class c cross join unnest(array['anon', 'authenticated']) r
     where c.relnamespace = 'raw'::regnamespace and c.relkind = 'S'
       and has_sequence_privilege(r, c.oid, 'USAGE,SELECT,UPDATE')
     union all
     select r || ' ' || p.oid::regprocedure::text
     from pg_proc p cross join unnest(array['anon', 'authenticated']) r
     where p.pronamespace = 'raw'::regnamespace
       and has_function_privilege(r, p.oid, 'EXECUTE')
   ) leaks),
  '');

-- The one door a client may use (rollout step 5a; the owner's answer of
-- 2026-10-30 to question 1 of the rollout plan): public.signal_run_status(),
-- the «Гости» screen's "updated at" line (20261030110000). It reads
-- raw.signal_runs as its owner and hands a manager of the company the kind of
-- signal, the job's stage and two times — no counts, no codes, nothing of a
-- guest. Only that exact function passes: no argument, security definer, an
-- empty search_path, closed to anon, and exactly these four result columns of
-- these types. A fifth column, an argument or another body that widens the
-- answer drops it from this list, and the check below names it again; the
-- guest signals suite calls it and checks the answer (check 38). Before the
-- migration the function does not exist and the list is empty.
create temp table raw_door (oid oid primary key);
insert into raw_door
select p.oid
from pg_proc p
where p.oid = to_regprocedure('public.signal_run_status()')
  and p.prosecdef
  and p.proconfig = array['search_path=""']
  and p.proargnames = array['kind', 'stage', 'last_run_at', 'last_ok_at']
  and p.proargmodes = array['t', 't', 't', 't']::"char"[]
  and p.proallargtypes = array[to_regtype('public.guest_signal_kind'), 'text'::regtype,
                               'timestamptz'::regtype, 'timestamptz'::regtype]::oid[]
  and not has_function_privilege('anon', p.oid, 'EXECUTE');

select pg_temp.check('no function that touches raw is callable by a client role, but the one door',
  (select coalesce(string_agg(p.oid::regprocedure::text, ', ' order by 1), '')
   from pg_proc p
   where p.pronamespace not in ('pg_catalog'::regnamespace, 'information_schema'::regnamespace)
     and p.prosrc ~ '\mraw\.'
     and p.oid not in (select d.oid from raw_door d)
     and (has_function_privilege('anon', p.oid, 'EXECUTE')
          or has_function_privilege('authenticated', p.oid, 'EXECUTE'))),
  '');

select pg_temp.check('no view built on raw is readable by a client role',
  (select coalesce(string_agg(distinct v.oid::regclass::text, ', '), '')
   from pg_rewrite rw
   join pg_class v on v.oid = rw.ev_class
   join pg_depend d on d.classid = 'pg_rewrite'::regclass and d.objid = rw.oid
   join pg_class t on t.oid = d.refobjid
   where t.relnamespace = 'raw'::regnamespace
     and v.oid <> t.oid
     and (has_table_privilege('anon', v.oid, 'SELECT')
          or has_table_privilege('authenticated', v.oid, 'SELECT'))),
  '');

select pg_temp.check('no default privilege hands a new raw object to a client role',
  (select coalesce(string_agg(distinct d.defaclrole::regrole::text || ' ' || d.defaclobjtype::text, ', '), '')
   from pg_default_acl d
   cross join lateral aclexplode(d.defaclacl) g
   where d.defaclnamespace in (0, 'raw'::regnamespace)
     and g.grantee in (0, 'anon'::regrole, 'authenticated'::regrole)),
  '');

rollback;
