-- public.reloop_apply: commits the row changes one server command produced, atomically,
-- and writes the audit_log row in the same transaction.
--
-- The server (lib/server/runner.ts) loads rows, runs a pure domain command, diffs the result
-- (lib/data/supabase/diff.ts) and sends the diff here. Each change is
--   { "table": "...", "op": "insert" | "update" | "delete" | "touch", "row": {...}, "expect_version": n? }
-- `update` writes only the columns present in `row`. With `expect_version`, the row must still be
-- at that version (optimistic concurrency): otherwise the whole call fails with SQLSTATE 40001 and
-- the server re-runs the command on fresh data. `touch` only bumps the version, to serialise
-- commands that read a row without changing it (a collector's active-pickup limit, a points balance).
--
-- Only the service role may call it.

create function public.reloop_apply(p_changes jsonb, p_audit jsonb default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  c jsonb;
  t text;
  op text;
  r jsonb;
  expected integer;
  rel regclass;
  cols text;
  set_cols text;
  pk_cols text;
  key_match text;
  version_clause text;
  n integer;
  total integer := 0;
  touched jsonb := '[]'::jsonb;
  allowed constant text[] := array[
    'profiles', 'addresses', 'collectors', 'recyclers', 'category_rates', 'pickups', 'pickup_items', 'pickup_events',
    'batches', 'batch_pickups', 'disputes', 'partner_businesses', 'coupons', 'coupon_redemptions',
    'reward_transactions', 'notifications', 'partner_inquiries'
  ];
begin
  for c in select value from jsonb_array_elements(coalesce(p_changes, '[]'::jsonb)) loop
    t := c ->> 'table';
    op := c ->> 'op';
    r := coalesce(c -> 'row', '{}'::jsonb);
    expected := (c ->> 'expect_version')::integer;

    if t is null or not (t = any (allowed)) then
      raise exception 'reloop_apply: table % is not writable', t using errcode = '22023';
    end if;
    if op is null or not (op = any (array['insert', 'update', 'delete', 'touch'])) then
      raise exception 'reloop_apply: unknown op %', op using errcode = '22023';
    end if;
    rel := format('public.%I', t)::regclass;

    -- Primary-key columns, in key order.
    select string_agg(format('%I', a.attname), ', ' order by array_position(i.indkey::int2[], a.attnum))
      into pk_cols
      from pg_index i
      join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey::int2[])
     where i.indrelid = rel and i.indisprimary;

    -- Columns present in the row (unknown keys are ignored).
    select string_agg(format('%I', a.attname), ', ' order by a.attnum)
      into cols
      from pg_attribute a
     where a.attrelid = rel and a.attnum > 0 and not a.attisdropped and a.attgenerated = '' and r ? a.attname;

    key_match := format('(%s) = (select %s from jsonb_populate_record(null::%s, $1))', pk_cols, pk_cols, rel);
    version_clause := case when expected is null then '' else ' and version = $2' end;

    if op = 'insert' then
      execute format('insert into %s (%s) select %s from jsonb_populate_record(null::%s, $1)', rel, cols, cols, rel) using r;
      n := 1;
    elsif op = 'update' then
      select string_agg(format('%I', a.attname), ', ' order by a.attnum)
        into set_cols
        from pg_attribute a
       where a.attrelid = rel and a.attnum > 0 and not a.attisdropped and a.attgenerated = '' and r ? a.attname
         and not exists (
           select 1 from pg_index i where i.indrelid = rel and i.indisprimary and a.attnum = any (i.indkey::int2[])
         );
      if set_cols is null then
        execute format('update %s set updated_at = now() where %s%s', rel, key_match, version_clause) using r, expected;
      else
        execute format(
          'update %s set (%s) = (select %s from jsonb_populate_record(null::%s, $1)) where %s%s',
          rel, set_cols, set_cols, rel, key_match, version_clause
        ) using r, expected;
      end if;
      get diagnostics n = row_count;
    elsif op = 'touch' then
      execute format('update %s set updated_at = now() where %s%s', rel, key_match, version_clause) using r, expected;
      get diagnostics n = row_count;
    else
      execute format('delete from %s where %s%s', rel, key_match, version_clause) using r, expected;
      get diagnostics n = row_count;
    end if;

    if n = 0 and op <> 'delete' then
      raise exception 'reloop_apply: % % changed or vanished', t, r using errcode = '40001';
    end if;

    total := total + n;
    touched := touched || jsonb_build_object('table', t, 'op', op);
  end loop;

  if p_audit is not null then
    insert into public.audit_log (actor_id, action, details)
    values (
      nullif(p_audit ->> 'actor', '')::uuid,
      coalesce(p_audit ->> 'action', 'unknown'),
      jsonb_build_object('args', coalesce(p_audit -> 'args', 'null'::jsonb), 'entities', coalesce(p_audit -> 'entities', '[]'::jsonb), 'changes', jsonb_array_length(touched))
    );
  end if;

  return total;
end $$;

revoke execute on function public.reloop_apply(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.reloop_apply(jsonb, jsonb) to service_role;
