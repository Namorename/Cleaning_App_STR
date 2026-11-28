-- Rollback of docs/one-off-writes/property-cases-backfill.sql: the company back to «not started».
-- Deletes every case of the company (their events and links go with them, on delete cascade) and
-- clears the start day, so the triggers and the night are a no-op again. Tasks, reviews, chats and
-- plans are untouched: a case only points at them. Decisions the office took on cases are lost —
-- read them first (docs/rollout/property-cases-1128.md, probe «decisions»). One statement.
do $$
declare
  v_host uuid := public.default_host_id();
  v_cases integer;
begin
  delete from public.property_cases c where c.host_id = v_host;
  get diagnostics v_cases = row_count;
  update public.hosts set property_cases_since = null where id = v_host;
  raise notice 'property cases rolled back: % cases deleted', v_cases;
end;
$$;
