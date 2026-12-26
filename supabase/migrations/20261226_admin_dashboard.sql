-- ============================================================================
-- Karar Matab — Enterprise eCommerce Admin Dashboard
-- Target Database: Supabase PostgreSQL
-- Migration: 20261226_admin_dashboard.sql
-- Non-destructive: reuses existing profiles, products, orders, order_items,
-- addresses, payments, return_requests, and shipping records.
-- ============================================================================

-- 1. Extend public.products with configurable low-stock threshold & optional cost price
alter table public.products
  add column if not exists min_stock_threshold integer not null default 5
    check (min_stock_threshold >= 0),
  add column if not exists cost_price integer
    check (cost_price is null or cost_price >= 0);

-- 2. Extend public.profiles with account status (passwords remain strictly in auth.users)
alter table public.profiles
  add column if not exists account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'blocked')),
  add column if not exists admin_notes text;

-- 3. Admin Store Settings (single configuration row)
create table if not exists public.admin_settings (
  id text primary key default 'default',
  store_name text not null default 'Karar Matab',
  contact_email text not null default 'support@kararmatab.com',
  contact_phone text not null default '+92 300 0000000',
  currency text not null default 'PKR',
  default_low_stock_threshold integer not null default 5
    check (default_low_stock_threshold >= 0),
  tax_rate_percent numeric(5,2) not null default 0.00
    check (tax_rate_percent >= 0 and tax_rate_percent <= 100),
  enable_dark_mode_default boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.admin_settings (id, store_name, currency, default_low_stock_threshold, tax_rate_percent)
values ('default', 'Karar Matab', 'PKR', 5, 0.00)
on conflict (id) do nothing;

-- 4. Admin-Managed Customer Directory Metadata (NO passwords ever stored here)
create table if not exists public.admin_managed_customers (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text not null default '',
  city text not null default 'Lahore',
  address text not null default '',
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'blocked')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_amc_email_unique on public.admin_managed_customers(lower(email));
create index if not exists idx_amc_status on public.admin_managed_customers(account_status);

-- 5. Admin Activity Audit Logs
create table if not exists public.admin_activity_logs (
  id text primary key,
  actor_email text not null,
  action text not null,
  entity_type text not null check (
    entity_type in ('order', 'product', 'inventory', 'customer', 'refund', 'shipping', 'settings', 'category', 'report')
  ),
  entity_id text not null default '',
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_aal_created_at on public.admin_activity_logs(created_at desc);
create index if not exists idx_aal_entity on public.admin_activity_logs(entity_type, entity_id);

-- 6. Performance Indexes for Real-Time Analytics Queries
create index if not exists idx_orders_created_status on public.orders(created_at desc, status);
create index if not exists idx_products_stock_threshold on public.products(stock_count, min_stock_threshold);

-- 7. Row-Level Security (strictly admin-only)
alter table public.admin_settings enable row level security;
alter table public.admin_managed_customers enable row level security;
alter table public.admin_activity_logs enable row level security;

drop policy if exists "Admin read settings" on public.admin_settings;
create policy "Admin read settings" on public.admin_settings
  for select to authenticated using (public.is_admin());
drop policy if exists "Admin manage settings" on public.admin_settings;
create policy "Admin manage settings" on public.admin_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage customer directory" on public.admin_managed_customers;
create policy "Admin manage customer directory" on public.admin_managed_customers
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin read activity logs" on public.admin_activity_logs;
create policy "Admin read activity logs" on public.admin_activity_logs
  for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert activity logs" on public.admin_activity_logs;
create policy "Admin insert activity logs" on public.admin_activity_logs
  for insert to authenticated with check (public.is_admin());

grant select, insert, update, delete on public.admin_settings, public.admin_managed_customers to authenticated;
grant select, insert on public.admin_activity_logs to authenticated;
