-- READ ONLY. The reviews the one-off link to cleanings looks for (docs/rollout/property-cases-1128.md,
-- step «связка»): reviews of stays that arrived from October 2026 on, not hidden, not linked yet —
-- with what a review read again from the PMS is matched by. Ids, scores and months; no text.
select coalesce(jsonb_agg(jsonb_build_object(
         'id', g.id,
         'listing', g.external_listing_id,
         'channel', g.channel,
         'rating', g.rating,
         'ratings', g.category_ratings,
         'submitted', to_char(g.submitted_at at time zone 'Europe/Prague', 'YYYY-MM'),
         'arrival', to_char(g.arrival_date, 'YYYY-MM'),
         'departure', to_char(g.departure_date, 'YYYY-MM')) order by g.id), '[]'::jsonb) as rows
from public.guest_signals g
where g.kind = 'review'
  and not g.is_hidden
  and g.arrival_date >= date '2026-10-01'
  and not exists (select 1 from public.review_cleaning_links l where l.signal_id = g.id);
