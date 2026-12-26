-- ============================================================================
-- Karar Matab — Shipping & Delivery Management System (PostgreSQL / Supabase)
-- Migration: 20261226_shipping_management.sql
-- Non-destructive: extends existing `public.orders`, `public.products`, and
--                  `public.shipping_zones` created in Sections 1–11.
-- ============================================================================

-- 1. Extend existing products & orders tables
alter table public.products
  add column if not exists weight_grams integer not null default 250 check (weight_grams > 0);

alter table public.orders
  add column if not exists country text not null default 'Pakistan',
  add column if not exists province text,
  add column if not exists shipping_method_type text,
  add column if not exists shipping_method_name text,
  add column if not exists shipping_zone_name text,
  add column if not exists pickup_location_id text,
  add column if not exists pickup_location_name text,
  add column if not exists total_weight_grams integer not null default 0 check (total_weight_grams >= 0),
  add column if not exists tracking_number text,
  add column if not exists courier_name text,
  add column if not exists estimated_delivery_date text;

create index if not exists idx_orders_tracking_number
  on public.orders(upper(tracking_number))
  where tracking_number is not null;

-- 2. Extend existing public.shipping_zones (from Section 10)
alter table public.shipping_zones
  add column if not exists countries text[] not null default array['Pakistan'],
  add column if not exists provinces text[] not null default array['*'],
  add column if not exists allowed_methods text[] not null default array['free_shipping','flat_rate','city_based','weight_based'],
  add column if not exists estimated_days_min integer not null default 2,
  add column if not exists estimated_days_max integer not null default 5,
  add column if not exists priority integer not null default 50,
  add column if not exists updated_at timestamptz not null default now();

-- 3. Shipping Methods Table
create table if not exists public.shipping_methods (
  id text primary key check (id in ('flat_rate', 'free_shipping', 'local_pickup', 'city_based', 'weight_based')),
  name text not null,
  description text not null default '',
  enabled boolean not null default true,
  flat_rate_fee integer not null default 220 check (flat_rate_fee >= 0),
  free_shipping_min_order integer not null default 2000 check (free_shipping_min_order >= 0),
  estimated_days_min integer not null default 2 check (estimated_days_min >= 0),
  estimated_days_max integer not null default 5 check (estimated_days_max >= estimated_days_min),
  extra_kg_rate integer not null default 120 check (extra_kg_rate >= 0),
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Shipping Zone Cities Table
create table if not exists public.shipping_zone_cities (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones(id) on delete cascade,
  country text not null default 'Pakistan',
  province text not null default '*',
  city text not null,
  created_at timestamptz not null default now(),
  unique (zone_id, country, city)
);

create index if not exists idx_szc_country_city on public.shipping_zone_cities(lower(country), lower(city));

-- 5. City-Based Shipping Rates Table
create table if not exists public.city_shipping_rates (
  id text primary key,
  city text not null,
  province text not null default 'Punjab',
  country text not null default 'Pakistan',
  rate integer not null default 200 check (rate >= 0),
  estimated_days_min integer not null default 1 check (estimated_days_min >= 0),
  estimated_days_max integer not null default 4 check (estimated_days_max >= estimated_days_min),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country, province, city)
);

-- 6. Weight-Based Shipping Tiers Table
create table if not exists public.weight_shipping_rates (
  id text primary key,
  label text not null,
  zone_name text,
  min_weight_grams integer not null default 0 check (min_weight_grams >= 0),
  max_weight_grams integer not null check (max_weight_grams > min_weight_grams),
  rate integer not null check (rate >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Local Pickup Locations Table
create table if not exists public.pickup_locations (
  id text primary key,
  name text not null,
  city text not null,
  province text not null,
  country text not null default 'Pakistan',
  address text not null,
  phone text not null,
  hours text not null default 'Mon–Sat, 9:30 AM – 8:30 PM',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Shipments Table (linked by order_code)
create table if not exists public.shipments (
  id text primary key,
  order_code text not null unique,
  tracking_number text not null unique,
  courier_name text not null default 'Karar Express / Pending',
  shipping_method_type text not null references public.shipping_methods(id),
  shipping_method_name text not null,
  shipping_zone_name text not null default 'Pakistan Nationwide Zone',
  pickup_location_id text references public.pickup_locations(id) on delete set null,
  pickup_location_name text,
  delivery_status text not null default 'Order Confirmed' check (
    delivery_status in ('Order Confirmed','Processing','Shipped','Out for Delivery','Delivered','Cancelled')
  ),
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  total_weight_grams integer not null default 0 check (total_weight_grams >= 0),
  estimated_delivery_date text,
  country text not null default 'Pakistan',
  province text not null default '',
  city text not null,
  address text not null,
  recipient_name text not null,
  recipient_phone text not null,
  recipient_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shipments_tracking_upper on public.shipments(upper(tracking_number));
create index if not exists idx_shipments_status on public.shipments(delivery_status);
create index if not exists idx_shipments_email_lower on public.shipments(lower(recipient_email));

-- 9. Shipment Events Timeline Table
create table if not exists public.shipment_events (
  id text primary key,
  shipment_id text not null references public.shipments(id) on delete cascade,
  status text not null check (
    status in ('Order Confirmed','Processing','Shipped','Out for Delivery','Delivered','Cancelled')
  ),
  location text not null default 'Lahore Hub',
  description text not null,
  source text not null default 'admin' check (source in ('system', 'admin', 'courier_api')),
  event_timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_shipment_events_shipment_id on public.shipment_events(shipment_id, event_timestamp desc);

-- 10. Server-Side Shipping Quote Validation RPC
create or replace function public.calculate_shipping_quote(
  p_country text,
  p_province text,
  p_city text,
  p_method_type text,
  p_subtotal_after_discount integer,
  p_total_weight_grams integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_method public.shipping_methods%rowtype;
  v_city_rate integer;
  v_weight_rate integer;
  v_cost integer := 0;
  v_eligible boolean := true;
  v_extra_kg integer := 0;
  v_max_weight integer := 0;
begin
  select * into v_method from public.shipping_methods where id = p_method_type and enabled = true;
  if not found then
    return jsonb_build_object('eligible', false, 'cost', 0, 'error', 'Selected shipping method is unavailable.');
  end if;

  if p_method_type = 'local_pickup' then
    v_cost := 0;
  elsif p_method_type = 'free_shipping' then
    if p_subtotal_after_discount >= v_method.free_shipping_min_order then
      v_cost := 0;
    else
      v_eligible := false;
      v_cost := v_method.flat_rate_fee;
    end if;
  elsif p_method_type = 'flat_rate' then
    v_cost := v_method.flat_rate_fee;
  elsif p_method_type = 'city_based' then
    select rate into v_city_rate
    from public.city_shipping_rates
    where active = true and lower(city) = lower(p_city) and lower(country) = lower(p_country)
    limit 1;
    v_cost := coalesce(v_city_rate, v_method.flat_rate_fee);
  elsif p_method_type = 'weight_based' then
    select rate into v_weight_rate
    from public.weight_shipping_rates
    where active = true
      and p_total_weight_grams >= min_weight_grams
      and p_total_weight_grams <= max_weight_grams
    order by min_weight_grams desc
    limit 1;
    if v_weight_rate is not null then
      v_cost := v_weight_rate;
    else
      select max_weight_grams, rate into v_max_weight, v_weight_rate
      from public.weight_shipping_rates
      where active = true
      order by max_weight_grams desc
      limit 1;
      v_extra_kg := greatest(1, ceil((greatest(0, p_total_weight_grams - coalesce(v_max_weight, 0)))::numeric / 1000.0)::integer);
      v_cost := coalesce(v_weight_rate, v_method.flat_rate_fee) + (v_extra_kg * v_method.extra_kg_rate);
    end if;
  end if;

  return jsonb_build_object(
    'eligible', v_eligible,
    'cost', v_cost,
    'method_type', p_method_type,
    'estimated_days_min', v_method.estimated_days_min,
    'estimated_days_max', v_method.estimated_days_max
  );
end;
$$;

-- 11. Seed Default Data
insert into public.shipping_methods
  (id, name, description, enabled, flat_rate_fee, free_shipping_min_order, estimated_days_min, estimated_days_max, extra_kg_rate, sort_order)
values
  ('free_shipping', 'Free Shipping', 'Complimentary delivery on qualifying orders', true, 0, 2000, 2, 4, 0, 1),
  ('flat_rate', 'Flat Rate Shipping', 'Fixed nationwide parcel rate regardless of weight', true, 220, 0, 2, 5, 0, 2),
  ('city_based', 'City-Based Delivery', 'Tailored rate calculated for your selected city', true, 200, 0, 1, 4, 0, 3),
  ('weight_based', 'Weight-Based Shipping', 'Fair courier pricing based on total parcel weight', true, 180, 0, 2, 5, 120, 4),
  ('local_pickup', 'Local Pickup (Dawakhana)', 'Collect directly from our Lahore or Rawalpindi branch', true, 0, 0, 0, 1, 0, 5)
on conflict (id) do nothing;

insert into public.city_shipping_rates (id, city, province, country, rate, estimated_days_min, estimated_days_max, active) values
  ('rate-lhr', 'Lahore', 'Punjab', 'Pakistan', 150, 1, 2, true),
  ('rate-rwp', 'Rawalpindi', 'Punjab', 'Pakistan', 180, 1, 2, true),
  ('rate-isb', 'Islamabad', 'Islamabad Capital Territory', 'Pakistan', 190, 2, 3, true),
  ('rate-khi', 'Karachi', 'Sindh', 'Pakistan', 220, 2, 4, true),
  ('rate-fsd', 'Faisalabad', 'Punjab', 'Pakistan', 180, 2, 3, true),
  ('rate-mul', 'Multan', 'Punjab', 'Pakistan', 200, 2, 3, true),
  ('rate-psh', 'Peshawar', 'Khyber Pakhtunkhwa', 'Pakistan', 250, 3, 5, true),
  ('rate-qta', 'Quetta', 'Balochistan', 'Pakistan', 320, 4, 6, true)
on conflict (id) do nothing;

insert into public.weight_shipping_rates (id, label, zone_name, min_weight_grams, max_weight_grams, rate, active) values
  ('wt-light', 'Light Parcel (0 – 500g)', null, 0, 500, 160, true),
  ('wt-std', 'Standard Parcel (501g – 1kg)', null, 501, 1000, 220, true),
  ('wt-med', 'Medium Parcel (1kg – 2kg)', null, 1001, 2000, 320, true),
  ('wt-heavy', 'Heavy Parcel (2kg – 5kg)', null, 2001, 5000, 480, true)
on conflict (id) do nothing;

insert into public.pickup_locations (id, name, city, province, country, address, phone, hours, active) values
  ('pickup-lhr-hq', 'Karar Matab Main Dawakhana (Lahore)', 'Lahore', 'Punjab', 'Pakistan', '14-B Main Market, Gulberg II, Lahore', '0305-8886882', 'Mon–Sat, 9:30 AM – 8:30 PM', true),
  ('pickup-rwp-branch', 'Karar Matab Saddar Clinic (Rawalpindi)', 'Rawalpindi', 'Punjab', 'Pakistan', 'Shop 7, Herbal Arcade, Saddar, Rawalpindi', '0300-1116282', 'Mon–Sat, 10:00 AM – 8:00 PM', true)
on conflict (id) do nothing;

-- 12. RLS Policies & Grants
alter table public.shipping_methods enable row level security;
alter table public.shipping_zone_cities enable row level security;
alter table public.city_shipping_rates enable row level security;
alter table public.weight_shipping_rates enable row level security;
alter table public.pickup_locations enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;

drop policy if exists "Public read shipping methods" on public.shipping_methods;
create policy "Public read shipping methods" on public.shipping_methods for select to anon, authenticated using (true);
drop policy if exists "Admin manage shipping methods" on public.shipping_methods;
create policy "Admin manage shipping methods" on public.shipping_methods for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read zone cities" on public.shipping_zone_cities;
create policy "Public read zone cities" on public.shipping_zone_cities for select to anon, authenticated using (true);
drop policy if exists "Admin manage zone cities" on public.shipping_zone_cities;
create policy "Admin manage zone cities" on public.shipping_zone_cities for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read city rates" on public.city_shipping_rates;
create policy "Public read city rates" on public.city_shipping_rates for select to anon, authenticated using (true);
drop policy if exists "Admin manage city rates" on public.city_shipping_rates;
create policy "Admin manage city rates" on public.city_shipping_rates for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read weight rates" on public.weight_shipping_rates;
create policy "Public read weight rates" on public.weight_shipping_rates for select to anon, authenticated using (true);
drop policy if exists "Admin manage weight rates" on public.weight_shipping_rates;
create policy "Admin manage weight rates" on public.weight_shipping_rates for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read pickup locations" on public.pickup_locations;
create policy "Public read pickup locations" on public.pickup_locations for select to anon, authenticated using (true);
drop policy if exists "Admin manage pickup locations" on public.pickup_locations;
create policy "Admin manage pickup locations" on public.pickup_locations for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Owners or admins read shipments" on public.shipments;
create policy "Owners or admins read shipments" on public.shipments for select to authenticated
  using (public.is_admin() or lower(coalesce(recipient_email, '')) = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists "Users insert own shipment" on public.shipments;
create policy "Users insert own shipment" on public.shipments for insert to authenticated with check (true);
drop policy if exists "Admin update delete shipments" on public.shipments;
create policy "Admin update delete shipments" on public.shipments for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Owners or admins read shipment events" on public.shipment_events;
create policy "Owners or admins read shipment events" on public.shipment_events for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.shipments s
      where s.id = shipment_events.shipment_id
        and lower(coalesce(s.recipient_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );
drop policy if exists "Admin manage shipment events" on public.shipment_events;
create policy "Admin manage shipment events" on public.shipment_events for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.shipping_methods, public.shipping_zone_cities, public.city_shipping_rates, public.weight_shipping_rates, public.pickup_locations to anon, authenticated;
grant insert, update, delete on public.shipping_methods, public.shipping_zone_cities, public.city_shipping_rates, public.weight_shipping_rates, public.pickup_locations to authenticated;
grant select, insert, update, delete on public.shipments, public.shipment_events to authenticated;
grant execute on function public.calculate_shipping_quote(text, text, text, text, integer, integer) to anon, authenticated;
