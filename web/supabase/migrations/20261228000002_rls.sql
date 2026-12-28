-- Row-level security. The browser (publishable key + user session) may only READ, and only
-- what the rules below allow. Every write goes through Next.js server code, which checks the
-- caller, runs the domain rules and commits with the secret key via public.reloop_apply.
--
--   household  its own profile, addresses, pickups, disputes, points, redemptions, notifications,
--              plus the collector and batches that handled its pickups
--   collector  open requests in the areas it serves (if verified), pickups it accepted,
--              its batches, and the households of those pickups
--   recycler   batches sent to it and the pickups and collectors behind them
--   admin      everything
--   anyone     materials, rates, partner businesses and coupons

-- ───────────────────────── Helpers ─────────────────────────
-- SECURITY DEFINER so policies can look at other tables without recursing through their RLS.

create function public.auth_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.auth_role() = 'admin', false)
$$;

-- Mirrors servesRequest() in lib/domain/pickup.ts.
create function public.collector_serves(p_area text, p_declined uuid[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.collectors c
    where c.user_id = auth.uid() and c.verification = 'verified' and p_area = any (c.areas)
  ) and not (auth.uid() = any (coalesce(p_declined, '{}')))
$$;

create function public.recycler_has_pickup(p_pickup uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.batch_pickups bp
    join public.batches b on b.id = bp.batch_id
    join public.recyclers r on r.id = b.recycler_id
    where bp.pickup_id = p_pickup and r.user_id = auth.uid()
  )
$$;

create function public.can_see_pickup(p_pickup uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.pickups p
    where p.id = p_pickup and (
      p.household_id = auth.uid()
      or p.collector_id = auth.uid()
      or public.is_admin()
      or (p.status = 'REQUESTED' and public.collector_serves(p.address_area, p.declined_by))
      or public.recycler_has_pickup(p.id)
    )
  )
$$;

create function public.can_see_batch(p_batch uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.batches b
    join public.recyclers r on r.id = b.recycler_id
    where b.id = p_batch and (
      b.collector_id = auth.uid()
      or r.user_id = auth.uid()
      or public.is_admin()
      or exists (
        select 1 from public.batch_pickups bp join public.pickups p on p.id = bp.pickup_id
        where bp.batch_id = b.id and p.household_id = auth.uid()
      )
    )
  )
$$;

create function public.can_see_profile(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_user = auth.uid()
    or public.is_admin()
    -- the household behind a pickup this user may see (collector, recycler)
    or exists (
      select 1 from public.pickups p
      where p.household_id = p_user and (
        p.collector_id = auth.uid()
        or (p.status = 'REQUESTED' and public.collector_serves(p.address_area, p.declined_by))
        or public.recycler_has_pickup(p.id)
      )
    )
    -- the collector who handled this household's pickup
    or exists (select 1 from public.pickups p where p.collector_id = p_user and p.household_id = auth.uid())
    -- the collector who sent this recycler a batch
    or exists (
      select 1 from public.batches b join public.recyclers r on r.id = b.recycler_id
      where b.collector_id = p_user and r.user_id = auth.uid()
    )
$$;

-- ───────────────────────── Enable RLS everywhere ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'addresses', 'collectors', 'recyclers', 'categories', 'category_rates', 'pickups', 'pickup_items',
    'pickup_events', 'batches', 'batch_pickups', 'disputes', 'partner_businesses', 'coupons', 'coupon_redemptions',
    'reward_transactions', 'notifications', 'partner_inquiries', 'audit_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ───────────────────────── Read policies ─────────────────────────
create policy profiles_read on public.profiles for select to authenticated using (public.can_see_profile(id));

create policy addresses_read on public.addresses for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy collectors_read on public.collectors for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or verification = 'verified');

create policy recyclers_read on public.recyclers for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or verification = 'verified');

create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy category_rates_read on public.category_rates for select to anon, authenticated using (true);
create policy partner_businesses_read on public.partner_businesses for select to anon, authenticated using (true);
create policy coupons_read on public.coupons for select to anon, authenticated using (true);

create policy pickups_read on public.pickups for select to authenticated using (
  household_id = auth.uid()
  or collector_id = auth.uid()
  or public.is_admin()
  or (status = 'REQUESTED' and public.collector_serves(address_area, declined_by))
  or public.recycler_has_pickup(id)
);
create policy pickup_items_read on public.pickup_items for select to authenticated using (public.can_see_pickup(pickup_id));
create policy pickup_events_read on public.pickup_events for select to authenticated using (public.can_see_pickup(pickup_id));

create policy batches_read on public.batches for select to authenticated using (public.can_see_batch(id));
create policy batch_pickups_read on public.batch_pickups for select to authenticated using (public.can_see_batch(batch_id));

create policy disputes_read on public.disputes for select to authenticated using (
  raised_by = auth.uid()
  or public.is_admin()
  or exists (select 1 from public.pickups p where p.id = pickup_id and p.collector_id = auth.uid())
);

create policy coupon_redemptions_read on public.coupon_redemptions for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy reward_transactions_read on public.reward_transactions for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy notifications_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy partner_inquiries_read on public.partner_inquiries for select to authenticated using (public.is_admin());
create policy audit_log_read on public.audit_log for select to authenticated using (public.is_admin());

-- No insert, update or delete policies exist, so RLS denies every client write.
-- Privileges say the same thing again (defence in depth):
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant select on public.categories, public.category_rates, public.partner_businesses, public.coupons to anon;
grant all on all tables in schema public to service_role;
revoke all on all sequences in schema public from anon, authenticated;
grant usage, select on all sequences in schema public to service_role;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.auth_role(), public.is_admin(), public.collector_serves(text, uuid[]), public.recycler_has_pickup(uuid),
  public.can_see_pickup(uuid), public.can_see_batch(uuid), public.can_see_profile(uuid)
  to authenticated;
