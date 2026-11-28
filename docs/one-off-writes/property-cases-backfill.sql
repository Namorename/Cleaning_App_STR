-- One-off (CORE, docs/property-cases.md §7, docs/rollout/property-cases-1128.md step 5): the start of
-- the cases of the company. Sets hosts.property_cases_since to today and loads what the last 90 days
-- hold, in the order it happened: every event it writes is marked backfill, no push is sent (the
-- cases send none in stage 1). Older work with no open task stays «История до запуска».
-- One SELECT; refuses a second run (the company started already, or holds cases).
-- Rollback: docs/one-off-writes/property-cases-backfill-rollback.sql.
select public.property_cases_start() as result;
