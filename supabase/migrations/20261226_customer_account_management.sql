-- ============================================================================
-- Karar Matab — Complete Customer Account Management System
-- Target Database: Supabase PostgreSQL
-- Migration: 20261226_customer_account_management.sql
-- Non-destructive: reuses existing profiles, addresses, products, orders, order_items.
-- ============================================================================

-- 1. Extend existing public.profiles
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists date_of_birth date,
  add column if not exists gender text check (gender is null or gender in ('Male', 'Female', 'Other', 'Prefer not to say')),
  add column if not exists email_verified boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

-- 2. Extend existing public.addresses
alter table public.addresses
  add column if not exists country text not null default 'Pakistan',
  add column if not exists province text default 'Punjab',
  add column if not exists postal_code text default '',
  add column if not exists is_default_shipping boolean not null default false,
  add column if not exists is_default_billing boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

-- 3. Configurable Return Policy Settings
create table if not exists public.return_policy_settings (
  id text primary key default 'default',
  return_window_days integer not null default 14 check (return_window_days >= 0 and return_window_days <= 365),
  allow_partial_returns boolean not null default true,
  require_description boolean not null default true,
  require_refund_confirmation boolean not null default true,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.return_policy_settings (id, return_window_days, allow_partial_returns, require_description, require_refund_confirmation, enabled)
values ('default', 14, true, true, true, true)
on conflict (id) do nothing;

-- 4. Return Requests
create table if not exists public.return_requests (
  id text primary key,
  request_number text not null unique,
  order_code text not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null,
  customer_name text not null,
  customer_phone text not null,
  reason text not null,
  description text not null default '',
  supporting_images jsonb not null default '[]'::jsonb,
  status text not null default 'Pending' check (
    status in (
      'Pending',
      'Approved',
      'Rejected',
      'Return Requested',
      'Product Received',
      'Refund Processing',
      'Refunded'
    )
  ),
  requested_refund_amount integer not null default 0 check (requested_refund_amount >= 0),
  refund_confirmed boolean not null default false,
  refund_processed_at timestamptz,
  admin_notes text,
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_refund_confirmed_before_refunded check (status <> 'Refunded' or refund_confirmed = true)
);

create index if not exists idx_return_requests_order_code on public.return_requests(order_code);
create index if not exists idx_return_requests_email on public.return_requests(lower(customer_email));
create index if not exists idx_return_requests_status on public.return_requests(status, created_at desc);

-- 5. Return Request Items
create table if not exists public.return_request_items (
  id uuid primary key default gen_random_uuid(),
  return_request_id text not null references public.return_requests(id) on delete cascade,
  product_id text not null,
  title text not null,
  pack_size text,
  ordered_quantity integer not null check (ordered_quantity > 0),
  return_quantity integer not null check (return_quantity > 0 and return_quantity <= ordered_quantity),
  unit_price integer not null check (unit_price >= 0),
  refund_amount integer not null check (refund_amount >= 0),
  created_at timestamptz not null default now(),
  unique (return_request_id, product_id)
);

create index if not exists idx_rri_return_request_id on public.return_request_items(return_request_id);

-- 6. Return Status History
create table if not exists public.return_status_history (
  id text primary key,
  return_request_id text not null references public.return_requests(id) on delete cascade,
  status text not null check (
    status in (
      'Pending',
      'Approved',
      'Rejected',
      'Return Requested',
      'Product Received',
      'Refund Processing',
      'Refunded'
    )
  ),
  note text not null default '',
  changed_by text not null default 'customer',
  created_at timestamptz not null default now()
);

create index if not exists idx_rsh_return_request_id on public.return_status_history(return_request_id, created_at desc);

-- 7. Invoice Records (1-to-1 per order_code)
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  order_code text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text,
  customer_name text not null,
  customer_phone text not null,
  billing_address jsonb not null default '{}'::jsonb,
  shipping_address jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null default 0 check (subtotal >= 0),
  shipping_charges integer not null default 0 check (shipping_charges >= 0),
  discount integer not null default 0 check (discount >= 0),
  tax integer not null default 0 check (tax >= 0),
  grand_total integer not null default 0 check (grand_total >= 0),
  payment_method text not null default 'Cash on Delivery (COD)',
  payment_status text not null default 'pending',
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_invoices_order_code on public.invoices(order_code);
create index if not exists idx_invoices_email on public.invoices(lower(customer_email));

-- 8. Row-Level Security (RLS)
alter table public.return_policy_settings enable row level security;
alter table public.return_requests enable row level security;
alter table public.return_request_items enable row level security;
alter table public.return_status_history enable row level security;
alter table public.invoices enable row level security;

drop policy if exists "Public read return policy" on public.return_policy_settings;
create policy "Public read return policy" on public.return_policy_settings for select to anon, authenticated using (true);
drop policy if exists "Admin manage return policy" on public.return_policy_settings;
create policy "Admin manage return policy" on public.return_policy_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers read own returns" on public.return_requests;
create policy "Customers read own returns" on public.return_requests for select to authenticated
  using (public.is_admin() or lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists "Customers create own returns" on public.return_requests;
create policy "Customers create own returns" on public.return_requests for insert to authenticated
  with check (lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email', '')) and status in ('Pending', 'Return Requested'));
drop policy if exists "Admin update returns" on public.return_requests;
create policy "Admin update returns" on public.return_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers read own return items" on public.return_request_items;
create policy "Customers read own return items" on public.return_request_items for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.return_requests r
      where r.id = return_request_items.return_request_id
        and lower(r.customer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );
drop policy if exists "Customers insert own return items" on public.return_request_items;
create policy "Customers insert own return items" on public.return_request_items for insert to authenticated
  with check (
    exists (
      select 1 from public.return_requests r
      where r.id = return_request_items.return_request_id
        and lower(r.customer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

drop policy if exists "Customers read own return history" on public.return_status_history;
create policy "Customers read own return history" on public.return_status_history for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.return_requests r
      where r.id = return_status_history.return_request_id
        and lower(r.customer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );
drop policy if exists "Admin insert return history" on public.return_status_history;
create policy "Admin insert return history" on public.return_status_history for insert to authenticated
  with check (public.is_admin() or changed_by = 'customer');

drop policy if exists "Customers read own invoices" on public.invoices;
create policy "Customers read own invoices" on public.invoices for select to authenticated
  using (public.is_admin() or lower(coalesce(customer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists "Customers insert own invoice" on public.invoices;
create policy "Customers insert own invoice" on public.invoices for insert to authenticated
  with check (public.is_admin() or lower(coalesce(customer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', '')));

grant select on public.return_policy_settings to anon, authenticated;
grant insert, update, delete on public.return_policy_settings to authenticated;
grant select, insert, update on public.return_requests, public.return_request_items, public.return_status_history, public.invoices to authenticated;
