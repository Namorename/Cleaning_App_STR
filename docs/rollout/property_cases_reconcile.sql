-- READ ONLY. The old theme states of «Качество объектов» (themeStateOf, packages/shared/src/quality)
-- against the new cases, for every house and theme the 12-month window shows. One SELECT.
with b as (
  select * from public.quality_bounds('12m', (now() at time zone 'Europe/Prague')::date)
),
rows as (
  select r
  from b,
       jsonb_array_elements(public.quality_theme_rows(public.default_host_id(),
                              (now() at time zone 'Europe/Prague')::date, b.grain, b.from_day,
                              b.prev_from, b.prev_to, null)) r
),
work_from as (
  select (min(pr.created_at) at time zone 'Europe/Prague')::date as d
  from public.problems pr where pr.host_id = public.default_host_id()
),
old as (
  select (r ->> 'property_id')::bigint as family, r ->> 'theme' as theme,
         case
           when (r ->> 'open_work')::int > 0 then 'in_work'
           when r ->> 'closed_on' is not null and r ->> 'last_on' is not null then
             case when (r ->> 'closed_on')::date >= (r ->> 'last_on')::date then 'fixed' else 'returned' end
           when (r ->> 'recent')::int > 0 and (r ->> 'work_180')::int = 0 then
             case when (r ->> 'recent')::int >= 2 and (r ->> 'older')::int = 0 then 'new' else 'single' end
           when r ->> 'last_on' is not null and (r ->> 'last_on')::date < (select d from work_from) then 'no_repair_data'
           else 'quiet'
         end as old_state
  from rows
),
new as (
  select o.*,
         coalesce(
           (select c.state::text from public.property_cases c
            where c.family_id = o.family and c.theme = o.theme
            order by c.is_current desc, c.opened_at desc limit 1),
           case when (public.property_case_rules() -> 'outside_themes') ? o.theme then 'outside'
                else 'no_case' end) as new_state
  from old o
)
select jsonb_build_object(
  'pairs', (select count(*) from new),
  'matrix', (select jsonb_object_agg(x.old_state, x.cells) from (
               select old_state, jsonb_object_agg(new_state, n) as cells
               from (select old_state, new_state, count(*) as n from new group by 1, 2) y
               group by old_state) x)
) as result;
