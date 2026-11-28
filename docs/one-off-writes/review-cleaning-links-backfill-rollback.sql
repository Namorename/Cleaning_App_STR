-- Rollback of the one-off review-cleaning-links-backfill.mjs: deletes the links that one statement
-- made. Every link it made carries its linked_at (now() of that statement, printed in its result as
-- «linked_at»); the links made at intake carry their own. Put that value in place of the placeholder.
-- One statement.
do $$
declare
  v_at text := '<linked_at from the run>';
  v_deleted integer;
begin
  if v_at like '<%' then
    raise exception 'Put the linked_at the one-off printed in place of the placeholder';
  end if;
  delete from public.review_cleaning_links l where l.linked_at = v_at::timestamptz;
  get diagnostics v_deleted = row_count;
  raise notice 'review cleaning links rolled back: % deleted', v_deleted;
end;
$$;
