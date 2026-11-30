-- ============================================================================
-- KARAR MATAB (Tibb-e-Unani Herbal Store) — Supabase PostgreSQL Schema & RLS
-- Run this entire script inside your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Enable UUID extension (already enabled by default on Supabase, safe guard)
create extension if not exists pgcrypto;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- Customer Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text not null default '',
  city text not null default 'Lahore',
  preferred_mizaj text not null default 'Balanced (Motadil)',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Saved Customer Delivery Addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (label in ('Home', 'Clinic / Office', 'Family')),
  recipient_name text not null,
  phone text not null,
  city text not null default 'Lahore',
  street_address text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_addresses_user_id on public.addresses(user_id);

-- Herbal Products Catalog (Optional server catalog mirror)
create table if not exists public.products (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  category text not null,
  price integer not null check (price >= 0),
  original_price integer,
  pack_size text,
  mizaj text,
  stock_status text not null default 'in-stock' check (stock_status in ('in-stock', 'low-stock', 'upcoming')),
  stock_count integer not null default 25 check (stock_count >= 0),
  created_at timestamptz not null default now()
);

-- Customer Orders (Supports both logged-in customers and Guest COD orders)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  phone text not null,
  city text not null,
  address text not null,
  payment_method text not null,
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  discount integer not null default 0 check (discount >= 0),
  total integer not null check (total >= 0),
  status text not null default 'Awaiting Confirmation',
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- Order Line Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  title text not null,
  pack_size text,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0)
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);

-- Contact Us Inquiries
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text not null,
  topic text not null,
  order_ref text,
  message text not null,
  created_at timestamptz not null default now()
);

-- Tabib Consultations & WhatsApp Callback Bookings
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  patient_name text not null,
  phone text not null,
  concern text not null,
  preferred_time text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. AUTOMATIC SIGNUP PROFILE TRIGGER & UPDATED_AT HELPER
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update
  set
    full_name = case
      when coalesce(excluded.full_name, '') <> '' then excluded.full_name
      else public.profiles.full_name
    end,
    email = excluded.email,
    phone = case
      when coalesce(excluded.phone, '') <> '' then excluded.phone
      else public.profiles.phone
    end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 4. ATOMIC ORDER SUBMISSION RPC (Safe for both Authenticated & Guest Checkout)
-- ============================================================================

create or replace function public.submit_karar_order(
  p_order_code text,
  p_customer_name text,
  p_phone text,
  p_city text,
  p_address text,
  p_payment_method text,
  p_subtotal integer,
  p_delivery_fee integer,
  p_discount integer,
  p_total integer,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_uid uuid := auth.uid();
  v_item jsonb;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item.';
  end if;

  insert into public.orders (
    order_code,
    user_id,
    customer_name,
    phone,
    city,
    address,
    payment_method,
    subtotal,
    delivery_fee,
    discount,
    total,
    status
  )
  values (
    p_order_code,
    v_uid,
    p_customer_name,
    p_phone,
    p_city,
    p_address,
    p_payment_method,
    p_subtotal,
    p_delivery_fee,
    p_discount,
    p_total,
    'Awaiting Confirmation'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    insert into public.order_items (
      order_id,
      product_id,
      title,
      pack_size,
      unit_price,
      quantity
    )
    values (
      v_order_id,
      coalesce(v_item ->> 'id', 'item'),
      coalesce(v_item ->> 'title', 'Herbal Formulation'),
      v_item ->> 'packSize',
      greatest(0, coalesce((v_item ->> 'price')::integer, 0)),
      greatest(1, coalesce((v_item ->> 'quantity')::integer, 1))
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_id,
    'order_code', p_order_code,
    'status', 'Awaiting Confirmation'
  );
end;
$$;

grant execute on function public.submit_karar_order(
  text, text, text, text, text, text, integer, integer, integer, integer, jsonb
) to anon, authenticated;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.contact_inquiries enable row level security;
alter table public.consultations enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Profiles: users can view, insert, and update only their own profile
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Addresses: users manage only their own saved addresses
drop policy if exists "Users can manage own addresses" on public.addresses;
create policy "Users can manage own addresses"
  on public.addresses for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Products: public read access for storefront
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  to anon, authenticated
  using (true);

-- Orders: authenticated customers can read only their own orders
drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders"
  on public.orders for select
  to authenticated
  using (auth.uid() = user_id);

-- Order items: authenticated customers can view line items of their own orders
drop policy if exists "Users can view own order items" on public.order_items;
create policy "Users can view own order items"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );

-- Contact inquiries: public/authenticated insert only (no public select to protect PII)
drop policy if exists "Anyone can submit contact inquiry" on public.contact_inquiries;
create policy "Anyone can submit contact inquiry"
  on public.contact_inquiries for insert
  to anon, authenticated
  with check (user_id is null or auth.uid() = user_id);

-- Consultations: public/authenticated insert only
drop policy if exists "Anyone can book consultation" on public.consultations;
create policy "Anyone can book consultation"
  on public.consultations for insert
  to anon, authenticated
  with check (user_id is null or auth.uid() = user_id);

-- Newsletter: public/authenticated insert only
drop policy if exists "Anyone can subscribe newsletter" on public.newsletter_subscribers;
create policy "Anyone can subscribe newsletter"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (true);
