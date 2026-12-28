-- ReLoop schema: every model of the web product.
-- Shapes mirror lib/domain/types.ts; lib/data/supabase/mapping.ts converts between the two.
-- Writes happen only through server code (public.reloop_apply, service role); see 0002 for RLS.

-- ───────────────────────── Enums ─────────────────────────
create type public.app_role as enum ('household', 'collector', 'recycler', 'admin', 'partner');
create type public.account_status as enum ('active', 'suspended');
create type public.household_kind as enum ('home', 'shop');
create type public.verification_status as enum ('pending', 'verified', 'rejected');
create type public.category_id as enum ('plastic', 'paper', 'metal', 'glass', 'ewaste');
create type public.pickup_status as enum (
  'REQUESTED', 'ACCEPTED', 'COLLECTED', 'CONFIRMED', 'IN_BATCH', 'DELIVERED', 'REWARDED', 'CANCELLED', 'DISPUTED'
);
create type public.time_window as enum ('morning', 'afternoon', 'evening');
create type public.batch_status as enum ('IN_TRANSIT', 'RECEIVED', 'FLAGGED', 'RESOLVED');
create type public.reward_type as enum ('earn', 'redeem', 'bonus', 'adjust');
create type public.dispute_reason as enum ('weight_low', 'rate_wrong', 'cash_short', 'items_missing', 'other');
create type public.dispute_status as enum ('open', 'resolved');
create type public.dispute_outcome as enum ('upheld_collector', 'adjusted', 'cancelled');
create type public.business_kind as enum ('food', 'grocery', 'pharmacy', 'services', 'education', 'retail');
create type public.inquiry_type as enum ('recycler', 'business', 'collector', 'ngo', 'other');
create type public.notification_kind as enum (
  'pickup_requested', 'pickup_accepted', 'pickup_collected', 'pickup_confirmed', 'pickup_disputed',
  'pickup_delivered', 'pickup_cancelled', 'points_ready', 'points_held', 'points_earned', 'dispute_resolved',
  'batch_incoming', 'batch_received', 'batch_flagged', 'verification_approved', 'coupon_redeemed'
);

-- ───────────────────────── Row housekeeping ─────────────────────────
-- updated_at on every update; version (optimistic concurrency) on versioned tables.
create function public.set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create function public.bump_version() returns trigger language plpgsql as $$
begin
  new.version := old.version + 1;
  return new;
end $$;

-- ───────────────────────── People ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '' check (char_length(phone) <= 32),
  email text,
  area text not null default '',
  kind public.household_kind,
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
create index profiles_role_idx on public.profiles (role);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null default 0,
  label text not null check (char_length(label) <= 60),
  line text not null check (char_length(line) <= 200),
  area text not null,
  landmark text check (char_length(landmark) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);

create table public.collectors (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  verification public.verification_status not null default 'pending',
  cnic_masked text not null default '',
  vehicle text not null default '',
  areas text[] not null default '{}',
  online boolean not null default false,
  rating numeric not null default 0 check (rating between 0 and 5),
  years_active integer not null default 0 check (years_active >= 0),
  applied_at timestamptz not null default now(),
  verified_at timestamptz,
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
create index collectors_areas_idx on public.collectors using gin (areas);

create table public.recyclers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null,
  materials public.category_id[] not null default '{}',
  address text not null default '',
  verification public.verification_status not null default 'pending',
  applied_at timestamptz not null default now(),
  verified_at timestamptz,
  updated_at timestamptz not null default now(),
  version integer not null default 1
);

-- ───────────────────────── Materials and rates ─────────────────────────
create table public.categories (
  id public.category_id primary key,
  sort_order smallint not null,
  name_en text not null,
  name_ur text not null
);
insert into public.categories (id, sort_order, name_en, name_ur) values
  ('plastic', 1, 'Plastic', 'پلاسٹک'),
  ('paper', 2, 'Paper & cardboard', 'کاغذ اور گتہ'),
  ('metal', 3, 'Metal', 'دھات'),
  ('glass', 4, 'Glass', 'شیشہ'),
  ('ewaste', 5, 'E-waste', 'الیکٹرانک کچرا');

create table public.category_rates (
  category public.category_id primary key references public.categories (id),
  household_rate_pkr numeric not null check (household_rate_pkr > 0),
  partner_rate_pkr numeric not null check (partner_rate_pkr >= household_rate_pkr),
  points_per_kg integer not null check (points_per_kg >= 0),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);

-- ───────────────────────── Pickups ─────────────────────────
create table public.pickups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  household_id uuid not null references public.profiles (id),
  collector_id uuid references public.profiles (id),
  -- The address is copied onto the pickup so later edits never rewrite history.
  address_id uuid,
  address_label text not null default '',
  address_line text not null default '',
  address_area text not null,
  address_landmark text,
  slot_date date not null,
  slot_window public.time_window not null,
  notes text check (char_length(notes) <= 500),
  photo_path text,
  scale_photo_path text,
  status public.pickup_status not null default 'REQUESTED',
  declined_by uuid[] not null default '{}',
  delivered_categories public.category_id[] not null default '{}',
  cash_paid_pkr numeric check (cash_paid_pkr >= 0),
  dispute_id uuid,
  points_awarded integer check (points_awarded >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
create index pickups_household_idx on public.pickups (household_id, created_at desc);
create index pickups_collector_idx on public.pickups (collector_id, status);
create index pickups_open_requests_idx on public.pickups (address_area) where status = 'REQUESTED';

create table public.pickup_items (
  pickup_id uuid not null references public.pickups (id) on delete cascade,
  category public.category_id not null references public.categories (id),
  position smallint not null default 0,
  estimated_kg numeric not null check (estimated_kg >= 0),
  actual_kg numeric check (actual_kg > 0 and actual_kg <= 500),
  rate_pkr numeric check (rate_pkr >= 0),
  primary key (pickup_id, category)
);

-- Status history: one row per transition, append-only.
create table public.pickup_events (
  pickup_id uuid not null references public.pickups (id) on delete cascade,
  seq smallint not null,
  status public.pickup_status not null,
  at timestamptz not null,
  by_user uuid references public.profiles (id) on delete set null,
  note text,
  primary key (pickup_id, seq)
);

-- ───────────────────────── Batches ─────────────────────────
create table public.batches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) = 6),
  collector_id uuid not null references public.profiles (id),
  recycler_id uuid not null references public.recyclers (id),
  category public.category_id not null references public.categories (id),
  total_kg numeric not null check (total_kg > 0),
  status public.batch_status not null default 'IN_TRANSIT',
  created_at timestamptz not null default now(),
  received_at timestamptz,
  received_kg numeric check (received_kg > 0 and received_kg <= 5000),
  variance double precision,
  resolution_note text,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
create index batches_collector_idx on public.batches (collector_id, created_at desc);
create index batches_recycler_idx on public.batches (recycler_id, status);

create table public.batch_pickups (
  batch_id uuid not null references public.batches (id) on delete cascade,
  pickup_id uuid not null references public.pickups (id),
  position smallint not null default 0,
  kg numeric not null check (kg > 0),
  primary key (batch_id, pickup_id)
);
create index batch_pickups_pickup_idx on public.batch_pickups (pickup_id);

-- ───────────────────────── Disputes ─────────────────────────
create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  pickup_id uuid not null references public.pickups (id) on delete cascade,
  raised_by uuid not null references public.profiles (id),
  reason public.dispute_reason not null,
  details text not null default '' check (char_length(details) <= 1000),
  raised_at timestamptz not null default now(),
  status public.dispute_status not null default 'open',
  outcome public.dispute_outcome,
  resolution_note text,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
create index disputes_pickup_idx on public.disputes (pickup_id);
create index disputes_open_idx on public.disputes (raised_at desc) where status = 'open';

-- pickups ↔ disputes reference each other; checked at commit so one transaction can add both.
alter table public.pickups
  add constraint pickups_dispute_fk foreign key (dispute_id) references public.disputes (id)
  on delete set null deferrable initially deferred;

-- ───────────────────────── Rewards ─────────────────────────
create table public.partner_businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  area text not null,
  kind public.business_kind not null,
  profile_id uuid references public.profiles (id) on delete set null,
  joined_at timestamptz not null default now()
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.partner_businesses (id),
  title_en text not null,
  title_ur text not null,
  detail_en text not null default '',
  detail_ur text not null default '',
  cost_points integer not null check (cost_points > 0),
  stock integer not null check (stock >= 0),
  valid_days integer not null check (valid_days > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id),
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null unique,
  at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index coupon_redemptions_user_idx on public.coupon_redemptions (user_id, at desc);

create table public.reward_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.reward_type not null,
  points integer not null,
  pickup_id uuid references public.pickups (id) on delete set null,
  redemption_id uuid references public.coupon_redemptions (id) on delete set null,
  at timestamptz not null default now()
);
create index reward_transactions_user_idx on public.reward_transactions (user_id, at desc);
-- Points for a pickup can be earned once.
create unique index reward_transactions_one_earn_per_pickup on public.reward_transactions (pickup_id) where type = 'earn';

-- ───────────────────────── Messages ─────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  params jsonb not null default '{}',
  href text,
  at timestamptz not null default now(),
  read boolean not null default false
);
create index notifications_user_idx on public.notifications (user_id, at desc);

create table public.partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 120),
  organisation text not null default '' check (char_length(organisation) <= 160),
  type public.inquiry_type not null,
  phone text not null check (char_length(phone) <= 32),
  city text not null default '' check (char_length(city) <= 80),
  message text not null default '' check (char_length(message) <= 2000),
  at timestamptz not null default now(),
  handled boolean not null default false
);

-- Who changed what. Written in the same transaction as the change (see reloop_apply).
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  details jsonb not null default '{}'
);
create index audit_log_at_idx on public.audit_log (at desc);
create index audit_log_actor_idx on public.audit_log (actor_id, at desc);

-- ───────────────────────── Triggers ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles', 'addresses', 'collectors', 'recyclers', 'category_rates', 'pickups', 'batches', 'disputes', 'coupons'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
  end loop;
  foreach t in array array['profiles', 'collectors', 'recyclers', 'category_rates', 'pickups', 'batches', 'disputes', 'coupons'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.bump_version()', t || '_version', t);
  end loop;
end $$;
