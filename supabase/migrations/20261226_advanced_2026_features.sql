-- ============================================================================
-- Karar Matab — Advanced 2026 AI-Powered eCommerce Features (All 14 Modules)
-- Target Database: Supabase PostgreSQL
-- Migration: 20261226_advanced_2026_features.sql
-- Non-destructive: reuses existing users, profiles, products, orders,
-- order_items, payments, addresses, return_requests, and shipping records.
-- ============================================================================

-- 0. Global Feature Toggle & Configuration Registry
create table if not exists public.feature_settings (
  feature_key text primary key,
  enabled boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 1. Extend orders & products non-destructively for currency snapshot & vendor ownership
alter table public.orders
  add column if not exists transaction_currency text not null default 'PKR',
  add column if not exists exchange_rate_applied numeric(12,6) not null default 1.000000,
  add column if not exists whatsapp_consent boolean not null default false;

alter table public.products
  add column if not exists vendor_id text,
  add column if not exists brand text default 'Karar Matab',
  add column if not exists personalization_enabled boolean not null default false,
  add column if not exists member_only boolean not null default false;

-- 2. AI Recommendations & Consent-Aware Browsing History
create table if not exists public.customer_browsing_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  session_id text not null,
  product_id text not null,
  category text,
  consent_granted boolean not null default false,
  viewed_at timestamptz not null default now()
);
create index if not exists idx_cbh_session_time on public.customer_browsing_history(session_id, viewed_at desc);
create index if not exists idx_cbh_product on public.customer_browsing_history(product_id);

create table if not exists public.product_recommendations (
  id uuid primary key default gen_random_uuid(),
  source_product_id text not null,
  recommended_product_id text not null,
  relation_type text not null check (relation_type in ('related','frequently_bought','similar','trending')),
  score numeric(6,3) not null default 0,
  updated_at timestamptz not null default now(),
  unique (source_product_id, recommended_product_id, relation_type)
);

-- 3. WhatsApp Notification Logs
create table if not exists public.whatsapp_notification_logs (
  id text primary key,
  order_code text not null,
  phone text not null,
  event_type text not null,
  template_name text not null,
  consent_verified boolean not null default false,
  delivery_status text not null check (delivery_status in ('queued','sent','delivered','failed','queued_not_configured','skipped_no_consent')),
  retry_count integer not null default 0,
  error_message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_wnl_order on public.whatsapp_notification_logs(order_code, created_at desc);
create index if not exists idx_wnl_status on public.whatsapp_notification_logs(delivery_status);

-- 4. Live Chat Conversations & Messages
create table if not exists public.chat_conversations (
  id text primary key,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  assigned_admin_email text,
  status text not null default 'open' check (status in ('open','pending','resolved','closed')),
  unread_admin_count integer not null default 0,
  unread_customer_count integer not null default 0,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id text primary key,
  conversation_id text not null references public.chat_conversations(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer','admin','system')),
  sender_name text not null,
  body text not null,
  attachment_name text,
  attachment_mime text,
  attachment_url text,
  created_at timestamptz not null default now()
);
create index if not exists idx_cm_conv_time on public.chat_messages(conversation_id, created_at asc);

-- 5. Multi-Vendor Marketplace
create table if not exists public.vendors (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  store_name text not null unique,
  owner_name text not null,
  email text not null unique,
  phone text not null default '',
  logo_url text,
  banner_url text,
  description text not null default '',
  commission_rate_percent numeric(5,2) not null default 12.00 check (commission_rate_percent >= 0 and commission_rate_percent <= 100),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  balance_pkr numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vendor_commissions (
  id text primary key,
  vendor_id text not null references public.vendors(id) on delete cascade,
  order_code text not null,
  gross_amount_pkr numeric(12,2) not null check (gross_amount_pkr >= 0),
  commission_rate_percent numeric(5,2) not null,
  commission_amount_pkr numeric(12,2) not null check (commission_amount_pkr >= 0),
  vendor_earning_pkr numeric(12,2) not null check (vendor_earning_pkr >= 0),
  status text not null default 'pending' check (status in ('pending','available','paid','reversed')),
  created_at timestamptz not null default now()
);
create index if not exists idx_vc_vendor on public.vendor_commissions(vendor_id, created_at desc);

create table if not exists public.vendor_payouts (
  id text primary key,
  vendor_id text not null references public.vendors(id) on delete cascade,
  amount_pkr numeric(12,2) not null check (amount_pkr > 0),
  payout_method text not null default 'Bank Transfer',
  account_reference text not null default '',
  status text not null default 'requested' check (status in ('requested','approved','paid','rejected')),
  admin_note text,
  requested_at timestamptz not null default now(),
  processed_at timestamptz
);

-- 6. Multi-Currency Rates (Base currency: PKR)
create table if not exists public.currency_rates (
  currency_code text primary key check (currency_code in ('PKR','USD','EUR','GBP','AED')),
  symbol text not null,
  rate_from_pkr numeric(14,8) not null check (rate_from_pkr > 0),
  is_manual_override boolean not null default true,
  gateway_supported boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.currency_rates (currency_code, symbol, rate_from_pkr, is_manual_override, gateway_supported) values
  ('PKR', 'Rs.', 1.00000000, true, true),
  ('USD', '$',   0.00360000, true, true),
  ('EUR', '€',   0.00330000, true, true),
  ('GBP', '£',   0.00285000, true, true),
  ('AED', 'AED', 0.01320000, true, true)
on conflict (currency_code) do nothing;

-- 7. Multi-Language Reviewed Product Translations
create table if not exists public.product_translations (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  language_code text not null check (language_code ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  title text not null,
  description text not null default '',
  category_label text not null default '',
  reviewed_by_admin boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (product_id, language_code)
);

-- 8. Subscription Plans & Customer Subscriptions
create table if not exists public.subscription_plans (
  id text primary key,
  product_id text,
  name text not null,
  billing_interval text not null check (billing_interval in ('weekly','monthly','yearly')),
  price_pkr numeric(12,2) not null check (price_pkr >= 0),
  discount_percent numeric(5,2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_subscriptions (
  id text primary key,
  plan_id text not null references public.subscription_plans(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null,
  status text not null default 'active' check (status in ('active','paused','past_due','cancelled')),
  next_billing_at timestamptz not null,
  retry_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Membership Plans & Customer Memberships
create table if not exists public.membership_plans (
  id text primary key,
  tier text not null unique check (tier in ('Free','Basic','Premium','VIP')),
  price_monthly_pkr numeric(12,2) not null default 0,
  discount_percent numeric(5,2) not null default 0 check (discount_percent >= 0 and discount_percent <= 100),
  free_shipping boolean not null default false,
  exclusive_access boolean not null default false,
  benefits jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.membership_plans (id, tier, price_monthly_pkr, discount_percent, free_shipping, exclusive_access, benefits) values
  ('mem-free', 'Free', 0, 0, false, false, '["Standard support","Order tracking"]'::jsonb),
  ('mem-basic', 'Basic', 499, 5, false, false, '["5% member discount","Priority dispatch"]'::jsonb),
  ('mem-premium', 'Premium', 1199, 10, true, true, '["10% member discount","Free nationwide shipping","Member-only formulations"]'::jsonb),
  ('mem-vip', 'VIP', 2499, 18, true, true, '["18% VIP discount","Free express shipping","Dedicated Hakeem desk","Early launch access"]'::jsonb)
on conflict (id) do nothing;

create table if not exists public.customer_memberships (
  id text primary key,
  plan_id text not null references public.membership_plans(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null unique,
  status text not null default 'active' check (status in ('active','expired','cancelled')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  auto_renew boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 10. Automated Inventory Movement Ledger
create table if not exists public.inventory_movements (
  id text primary key,
  product_id text not null,
  vendor_id text references public.vendors(id) on delete set null,
  order_code text,
  previous_stock integer not null,
  delta integer not null,
  new_stock integer not null check (new_stock >= 0),
  reason text not null check (reason in ('order_confirmed','order_cancelled','manual_adjust','bulk_adjust','restock','return_restock')),
  actor_email text not null default 'system',
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_im_product_time on public.inventory_movements(product_id, created_at desc);

-- 11. Product Personalization Fields & Order Item Personalizations
create table if not exists public.product_personalization_fields (
  id text primary key,
  product_id text not null,
  label text not null,
  field_type text not null check (field_type in ('text','textarea','color','size','select','image')),
  required boolean not null default false,
  max_length integer not null default 60,
  extra_charge_pkr integer not null default 0 check (extra_charge_pkr >= 0),
  options jsonb not null default '[]'::jsonb,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
create index if not exists idx_ppf_product on public.product_personalization_fields(product_id);

create table if not exists public.order_item_personalizations (
  id uuid primary key default gen_random_uuid(),
  order_code text not null,
  product_id text not null,
  field_values jsonb not null default '{}'::jsonb,
  uploaded_image_url text,
  total_surcharge_pkr integer not null default 0 check (total_surcharge_pkr >= 0),
  created_at timestamptz not null default now()
);
create index if not exists idx_oip_order on public.order_item_personalizations(order_code);

-- Enable RLS across new tables
alter table public.feature_settings enable row level security;
alter table public.customer_browsing_history enable row level security;
alter table public.product_recommendations enable row level security;
alter table public.whatsapp_notification_logs enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.vendors enable row level security;
alter table public.vendor_commissions enable row level security;
alter table public.vendor_payouts enable row level security;
alter table public.currency_rates enable row level security;
alter table public.product_translations enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.customer_subscriptions enable row level security;
alter table public.membership_plans enable row level security;
alter table public.customer_memberships enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.product_personalization_fields enable row level security;
alter table public.order_item_personalizations enable row level security;

-- Public read policies for non-sensitive catalog config
drop policy if exists "Public read feature_settings" on public.feature_settings;
create policy "Public read feature_settings" on public.feature_settings for select to anon, authenticated using (true);
drop policy if exists "Admin write feature_settings" on public.feature_settings;
create policy "Admin write feature_settings" on public.feature_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read currency_rates" on public.currency_rates;
create policy "Public read currency_rates" on public.currency_rates for select to anon, authenticated using (true);
drop policy if exists "Admin write currency_rates" on public.currency_rates;
create policy "Admin write currency_rates" on public.currency_rates for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read membership_plans" on public.membership_plans;
create policy "Public read membership_plans" on public.membership_plans for select to anon, authenticated using (active = true or public.is_admin());
drop policy if exists "Public read subscription_plans" on public.subscription_plans;
create policy "Public read subscription_plans" on public.subscription_plans for select to anon, authenticated using (active = true or public.is_admin());
drop policy if exists "Public read reviewed translations" on public.product_translations;
create policy "Public read reviewed translations" on public.product_translations for select to anon, authenticated using (reviewed_by_admin = true or public.is_admin());
drop policy if exists "Public read personalization fields" on public.product_personalization_fields;
create policy "Public read personalization fields" on public.product_personalization_fields for select to anon, authenticated using (enabled = true or public.is_admin());
drop policy if exists "Admin manage inventory movements" on public.inventory_movements;
create policy "Admin manage inventory movements" on public.inventory_movements for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin manage whatsapp logs" on public.whatsapp_notification_logs;
create policy "Admin manage whatsapp logs" on public.whatsapp_notification_logs for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin manage vendors" on public.vendors;
create policy "Admin manage vendors" on public.vendors for all to authenticated using (public.is_admin() or user_id = auth.uid()) with check (public.is_admin() or user_id = auth.uid());
