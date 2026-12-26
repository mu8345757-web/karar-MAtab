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
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists role text not null default 'customer';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('customer', 'admin'));
  end if;
end $$;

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

-- Herbal Products Catalog & Gallery URLs
create table if not exists public.products (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  category text not null,
  price integer not null check (price >= 0),
  original_price integer,
  pack_size text,
  mizaj text,
  image_url text not null default '',
  images text[] not null default '{}',
  stock_status text not null default 'in-stock' check (stock_status in ('in-stock', 'low-stock', 'upcoming')),
  stock_count integer not null default 25 check (stock_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.products
  add column if not exists image_url text not null default '';

alter table public.products
  add column if not exists images text[] not null default '{}';

-- Normalized Product Gallery Images (Up to 4 images per product)
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  image_url text not null,
  storage_path text,
  alt_text text not null default '',
  is_main boolean not null default false,
  sort_order integer not null default 0 check (sort_order >= 0 and sort_order < 4),
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_id
  on public.product_images(product_id, sort_order);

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

-- Profile is managed directly in application logic upon signup/login.

-- Prevent non-admin client updates from elevating profiles.role
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('karar.allow_role_change', true) is distinct from 'on' then
    if auth.uid() is not null and new.role is distinct from old.role then
      new.role := old.role;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_role on public.profiles;
create trigger trg_profiles_protect_role
  before update on public.profiles
  for each row
  execute function public.protect_profile_role();

-- ============================================================================
-- 3B. STORE ADMIN HELPERS & PRODUCT GALLERY MANAGEMENT RPC
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.has_store_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where role = 'admin'
  );
$$;

grant execute on function public.has_store_admin() to anon, authenticated;

create or replace function public.claim_store_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Please sign in before claiming Store Admin access.';
  end if;

  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'Store Admin has already been assigned.';
  end if;

  select email into v_email from auth.users where id = v_uid;

  perform set_config('karar.allow_role_change', 'on', true);

  insert into public.profiles (id, email, role)
  values (v_uid, coalesce(v_email, ''), 'admin')
  on conflict (id) do update
    set role = 'admin';

  return true;
end;
$$;

revoke all on function public.claim_store_admin() from public, anon;
grant execute on function public.claim_store_admin() to authenticated;

create or replace function public.save_product_gallery(
  p_product_id text,
  p_images jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_idx integer := 0;
  v_main_url text := '';
  v_urls text[] := '{}';
  v_has_main boolean := false;
  v_url text;
begin
  if not public.is_admin() then
    raise exception 'Store Admin access is required to manage product images.';
  end if;

  if not exists (select 1 from public.products where id = p_product_id) then
    raise exception 'Product not found: %', p_product_id;
  end if;

  if jsonb_typeof(p_images) <> 'array' then
    raise exception 'Images payload must be a JSON array.';
  end if;

  if jsonb_array_length(p_images) > 4 then
    raise exception 'Each product supports a maximum of 4 gallery images.';
  end if;

  delete from public.product_images where product_id = p_product_id;

  for v_item in select * from jsonb_array_elements(p_images)
  loop
    v_url := btrim(coalesce(v_item ->> 'imageUrl', ''));
    if v_url = '' then
      continue;
    end if;

    if lower(v_url) like 'javascript:%' or lower(v_url) like 'data:%' then
      raise exception 'Unsupported image URL scheme.';
    end if;

    if coalesce((v_item ->> 'isMain')::boolean, false) and not v_has_main then
      v_has_main := true;
      v_main_url := v_url;
    end if;

    if v_main_url = '' then
      v_main_url := v_url;
    end if;

    v_urls := array_append(v_urls, v_url);

    insert into public.product_images (
      product_id,
      image_url,
      storage_path,
      alt_text,
      is_main,
      sort_order
    )
    values (
      p_product_id,
      v_url,
      nullif(btrim(coalesce(v_item ->> 'storagePath', '')), ''),
      coalesce(v_item ->> 'altText', ''),
      case
        when v_has_main and v_url = v_main_url then coalesce((v_item ->> 'isMain')::boolean, false)
        else false
      end,
      v_idx
    );

    v_idx := v_idx + 1;
  end loop;

  if v_idx > 0 and not v_has_main then
    update public.product_images
    set is_main = true
    where id = (
      select id from public.product_images
      where product_id = p_product_id
      order by sort_order asc
      limit 1
    );
  end if;

  update public.products
  set
    image_url = v_main_url,
    images = v_urls
  where id = p_product_id;

  return jsonb_build_object(
    'product_id', p_product_id,
    'main_image', v_main_url,
    'count', v_idx
  );
end;
$$;

revoke all on function public.save_product_gallery(text, jsonb) from public, anon;
grant execute on function public.save_product_gallery(text, jsonb) to authenticated;

-- ============================================================================
-- 4. ATOMIC ORDER SUBMISSION RPC (Requires Authenticated Customer Account)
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
  if v_uid is null then
    raise exception 'Authentication required. Please create an account or sign in before placing an order.';
  end if;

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

revoke all on function public.submit_karar_order(
  text, text, text, text, text, text, integer, integer, integer, integer, jsonb
) from public, anon;

grant execute on function public.submit_karar_order(
  text, text, text, text, text, text, integer, integer, integer, integer, jsonb
) to authenticated;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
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

-- Products & Product Images: public read access; admin-only write
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can read product images" on public.product_images;
create policy "Public can read product images"
  on public.product_images for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage product images" on public.product_images;
create policy "Admins can manage product images"
  on public.product_images for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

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

-- ============================================================================
-- 5B. SUPABASE STORAGE BUCKET & RLS FOR PRODUCT IMAGES
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

drop policy if exists "Public can view product storage images" on storage.objects;
create policy "Public can view product storage images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product storage images" on storage.objects;
create policy "Admins can upload product storage images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can update product storage images" on storage.objects;
create policy "Admins can update product storage images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can delete product storage images" on storage.objects;
create policy "Admins can delete product storage images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================================
-- 6. TABLE GRANTS FOR ANON & AUTHENTICATED ROLES
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select on public.products, public.product_images to anon, authenticated;
grant insert on public.contact_inquiries, public.consultations, public.newsletter_subscribers to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant insert, update, delete on public.products, public.product_images to authenticated;

-- ============================================================================
-- 7. SEED KARAR MATAB HERBAL PRODUCTS & 4-IMAGE GALLERIES
-- ============================================================================

insert into public.products (id, title, subtitle, category, price, original_price, pack_size, mizaj, image_url, images, stock_status, stock_count)
values
  (
    'com-fasionate-care', 'Com Fasionate Care', '(10 Tabs)', 'Immunity', 999, 1999, '10 Tabs Bottle', 'Balanced (Motadil)',
    '/src/assets/images/com_fasionate_bottle_1796037933510.jpg',
    array[
      '/src/assets/images/com_fasionate_bottle_1796037933510.jpg',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDdCAZ0f5xoWlRCz46s9oObTQvVHkywPjknRYmX5AQg6GM8PnQSgzmikYWhJkzWoHQYe43CEyW9kNiF3YAaWnA8aIwvkIqVPr0dRN7i7_oJp3miFwBo0tQp7bS8rd4Rsrhw6HdOUgA9cBLHzVoyDULyFXe-_xP7uohpkHJawfRsFaFeX5E871MllEgmrXM7Cu2inZrwN9mEJSpmWtinmTTEHjebNo-SfL8r8sZf',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg'
    ],
    'in-stock', 42
  ),
  (
    'majoon-e-aziz', 'Majoon-e-Aziz', '(200g)', 'Vitality', 1499, 2499, '200g Glass Jar', 'Warm & Moist (Har Ratab)',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBSK7840VM2ps9UKbJc3FZOoX4f0U8Qm8OLG03aGC2c67Uz6Ub8lZRDYaG2R7sqI1hPEkW0mTRqWQoZFL1AvAqQmqxzGaWksOj6vbYpMqn3A1gs6-XZjNeW8h7NPO6H3RNIGb5GM5wTQHm1eEqq5cBl9qKuUoSzH7PSQKIFY1KhdgdO5LqFvuH7b_qYvMvWGgpslyAiqq96-H7SAq5eVXiCXs-PQk194LoxNTFJ',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBSK7840VM2ps9UKbJc3FZOoX4f0U8Qm8OLG03aGC2c67Uz6Ub8lZRDYaG2R7sqI1hPEkW0mTRqWQoZFL1AvAqQmqxzGaWksOj6vbYpMqn3A1gs6-XZjNeW8h7NPO6H3RNIGb5GM5wTQHm1eEqq5cBl9qKuUoSzH7PSQKIFY1KhdgdO5LqFvuH7b_qYvMvWGgpslyAiqq96-H7SAq5eVXiCXs-PQk194LoxNTFJ',
      '/src/assets/images/majoon_aziz_open_1796037933606.jpg',
      '/src/assets/images/honey_saffron_closeup_1796038073989.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg'
    ],
    'in-stock', 35
  ),
  (
    'jujubid-reri-relief', 'Jujubid Reri Relief', '(100g)', 'Digestion', 499, 799, '100g Pack', 'Cooling & Moist (Barid Ratab)',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBjLnMLpUf1BOVCbeA-aGDUsLj5TvlXifk0dicvsNEVlvwgqsUH3pE_loKbZy4bnCcxIFtz19-rid-Pm4euLErqOgm4_qMidYSe_q0c-ja9U_WFkjZFUZaz7Au_E0UPD2uP_YLeXMBF_yT9GI4yfWJtONrQI3jNV2QWyH-ZKnPhFxd5M3GqmVw1r70Rs44uMUobK4s7TAenGJ7yJE6WO0_iKodTxDXE8KPoed4s',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBjLnMLpUf1BOVCbeA-aGDUsLj5TvlXifk0dicvsNEVlvwgqsUH3pE_loKbZy4bnCcxIFtz19-rid-Pm4euLErqOgm4_qMidYSe_q0c-ja9U_WFkjZFUZaz7Au_E0UPD2uP_YLeXMBF_yT9GI4yfWJtONrQI3jNV2QWyH-ZKnPhFxd5M3GqmVw1r70Rs44uMUobK4s7TAenGJ7yJE6WO0_iKodTxDXE8KPoed4s',
      '/src/assets/images/jujubid_relief_jar_1796037931883.jpg',
      '/src/assets/images/copper_distillate_arq_pour_1796038073600.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 50
  ),
  (
    'aq-e-kabiduler', 'Aq-e-Kabiduler', '(200ml)', 'Digestion', 799, 1299, '200ml Glass Bottle', 'Cold & Moist (Barid Ratab)',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuANBtM234KCHSfklhrok8Q_fCHV8FPnbcCwmGjaZFc98FKs-ZRuRFONRbVnf1TR5QroXHFIN5hrGKhrDBjJ40jhdnd6ug8YzAvRcd--o7C4YSo8laT1jFxlCu34aG1JLW8XUDecDIIHVshYgtInp2077Db8mRFn4v9mq8ngHnfXMeMi1Zl4fuVliDUbvy44DyyOllO3fTsv-HGpJsigTpQoLddua5tik-IO2bxj',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuANBtM234KCHSfklhrok8Q_fCHV8FPnbcCwmGjaZFc98FKs-ZRuRFONRbVnf1TR5QroXHFIN5hrGKhrDBjJ40jhdnd6ug8YzAvRcd--o7C4YSo8laT1jFxlCu34aG1JLW8XUDecDIIHVshYgtInp2077Db8mRFn4v9mq8ngHnfXMeMi1Zl4fuVliDUbvy44DyyOllO3fTsv-HGpJsigTpQoLddua5tik-IO2bxj',
      '/src/assets/images/arq_kabiduler_bottle_1796037933272.jpg',
      '/src/assets/images/copper_distillate_arq_pour_1796038073600.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 38
  ),
  (
    'qurs-e-masiget', 'Qurs-e-Masiget', '(50 Tabs)', 'Joint Care', 999, 1499, '50 Tablets Jar', 'Warm & Dry (Har Yabis)',
    '/src/assets/images/qurs_masiget_tablets_1796037933038.jpg',
    array[
      '/src/assets/images/qurs_masiget_tablets_1796037933038.jpg',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBUzblBFtUy2InYBk25vWWQA2bVHE6kIUikIMfRaTd2sGNZpzEyuCKRONzdDTE6U5q98hbef1BIGWuAD7RN5UtcRwcghrpcAfxrMJoqbrsKAtT_YZybgdiMZBTvLqC2qceJBAWpODHFPeKgHC_Ks3eHz_LJzZKJnrGURrxzpJa998wsoIpsDzlbCljp705bxwYA554lwaxoFX4-5B_bEuSdm-OD6lBEg4ZK-kn0',
      '/src/assets/images/herbal_oil_dropper_closeup_1796038072735.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 29
  ),
  (
    'jazib-e-dilshaan', 'Jazib-e-Dilshaan', '(100g)', 'Vitality', 1199, 1999, '100g Sealed Jar', 'Balanced Warm',
    '/src/assets/images/jazib_dilshaan_jar_1796038027405.jpg',
    array[
      '/src/assets/images/jazib_dilshaan_jar_1796038027405.jpg',
      '/src/assets/images/safoof_mughaliz_powder_1796037933739.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg'
    ],
    'in-stock', 27
  ),
  (
    'roghan-suranjan-pain-oil', 'Roghan Suranjan Pain Oil', '(120ml)', 'Herbal Oils', 890, 1480, '120ml Bottle', 'Warm & Dry (Har Yabis)',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDRFThbdVsq92tJofEwnUWvZrmNi8dskQZNOhmIt3DS-xEJvprqlz0KXmkLBZ4vvKzJ4-TdLM4cOlLgtM9xYRDljv8nLtuR7krOnUSWjL95lE3prxTNB1_FFt8bEOHjBiusfePMU_ZaROxlM1YQw4LQNo77aLvbbhIjyJgvrBo0Yi6WIDwEO34RyRU16Hp8xSuAnTCRHxCSvBg8xZqqRGw8-EQODELOrUNvypm0',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDRFThbdVsq92tJofEwnUWvZrmNi8dskQZNOhmIt3DS-xEJvprqlz0KXmkLBZ4vvKzJ4-TdLM4cOlLgtM9xYRDljv8nLtuR7krOnUSWjL95lE3prxTNB1_FFt8bEOHjBiusfePMU_ZaROxlM1YQw4LQNo77aLvbbhIjyJgvrBo0Yi6WIDwEO34RyRU16Hp8xSuAnTCRHxCSvBg8xZqqRGw8-EQODELOrUNvypm0',
      '/src/assets/images/roghan_suranjan_oil_1796037933144.jpg',
      '/src/assets/images/herbal_oil_dropper_closeup_1796038072735.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 44
  ),
  (
    'jin-dantiyan-powder', 'Jin Dantiyan Herbal Manjan', '(100g)', 'Dental', 340, 480, '100g Shaker Jar', 'Balanced Astringent',
    '/src/assets/images/jin_dantiyan_manjan_1796037933739.jpg',
    array[
      '/src/assets/images/jin_dantiyan_manjan_1796037933739.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 60
  ),
  (
    'bundle-pot-10', 'Family Daily Hikmat Bundle', 'Pot 10', 'Digestion', 1999, 2850, '4-Item Family Pack', 'Balanced (Motadil)',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAy7IDtECZMzT4iecqHgFGGGsU7CiQbWcL4SUvvVqtIwepxuLWM7gGfPLp5sGa2CtAKPBpN-Hz_qUL828K0WfWfRNAkSC_mgTEw3xtZirrrQyCOxTXsh4M7uDIzCb8DdZALySCjvFm_kTW8hHMqRk9V_UU22W7vzZGYgBwhWRXig30axQbEsEf4o03V0gWTfHqChKQPMRwNfXFTlJ4vVBC_-Rv7on3LNTKoX7E0',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAy7IDtECZMzT4iecqHgFGGGsU7CiQbWcL4SUvvVqtIwepxuLWM7gGfPLp5sGa2CtAKPBpN-Hz_qUL828K0WfWfRNAkSC_mgTEw3xtZirrrQyCOxTXsh4M7uDIzCb8DdZALySCjvFm_kTW8hHMqRk9V_UU22W7vzZGYgBwhWRXig30axQbEsEf4o03V0gWTfHqChKQPMRwNfXFTlJ4vVBC_-Rv7on3LNTKoX7E0',
      '/src/assets/images/unani_gift_box_pack_1796038073730.jpg',
      '/src/assets/images/jujubid_relief_jar_1796037931883.jpg',
      '/src/assets/images/copper_distillate_arq_pour_1796038073600.jpg'
    ],
    'in-stock', 20
  ),
  (
    'bundle-pot-3-immunity', 'Immunity & Heart Care Bundle', 'Pot 3', 'Immunity', 1999, 2799, '4-Item Family Pack', 'Balanced Cooling',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAYjzMm97pIKr-d2G2DgB8t65BM0qgmfdlejw2rJExI3TTuLtmvH6vl-1JlRhRbzlcJjFRAW5mQf1R6KhvYb2gUovF0S4GrgSdSrS_UZw3taIfeNmRxjJoC-jDn4Jkfmm7to0oY4gEou5J3ffeAGJEXqXOJQMlfE28B59Ox8puscRYsy0mUgp6Arx7UzjJ4U9t_J6KEBBQM0n-g7LkkPMRAaOlX2CEcj7I3qenO',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAYjzMm97pIKr-d2G2DgB8t65BM0qgmfdlejw2rJExI3TTuLtmvH6vl-1JlRhRbzlcJjFRAW5mQf1R6KhvYb2gUovF0S4GrgSdSrS_UZw3taIfeNmRxjJoC-jDn4Jkfmm7to0oY4gEou5J3ffeAGJEXqXOJQMlfE28B59Ox8puscRYsy0mUgp6Arx7UzjJ4U9t_J6KEBBQM0n-g7LkkPMRAaOlX2CEcj7I3qenO',
      '/src/assets/images/unani_gift_box_pack_1796038073730.jpg',
      '/src/assets/images/honey_saffron_closeup_1796038073989.jpg',
      '/src/assets/images/arq_kabiduler_bottle_1796037933272.jpg'
    ],
    'in-stock', 18
  ),
  (
    'bundle-pot-3-vitality', 'Joint & Vitality Saver Bundle', 'Pot 3', 'Vitality', 1999, 2950, '4-Item Care Pack', 'Warm & Restorative',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuD0kPQ3iioNvDXbNPYS4glayjRzUfNNOaDxWrAdpAttSu7pdJut-HHUmQ9HNUbr1spW9Xzu2BaQge9SMj-B2Guc7JDgCFTSWvBbtSTeQaB3p6ykZB-AhJ5uIOFhRkLe6NKe3n0zi7jOEZixOk5bsRDk5cU-cxggqwjnA6FB5AsvMANn-vkg7YhCSbczH6C1-n2yb_n0NKYwgf1d44E6yrOBtES_sMNyQr4gWqmm',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD0kPQ3iioNvDXbNPYS4glayjRzUfNNOaDxWrAdpAttSu7pdJut-HHUmQ9HNUbr1spW9Xzu2BaQge9SMj-B2Guc7JDgCFTSWvBbtSTeQaB3p6ykZB-AhJ5uIOFhRkLe6NKe3n0zi7jOEZixOk5bsRDk5cU-cxggqwjnA6FB5AsvMANn-vkg7YhCSbczH6C1-n2yb_n0NKYwgf1d44E6yrOBtES_sMNyQr4gWqmm',
      '/src/assets/images/unani_gift_box_pack_1796038073730.jpg',
      '/src/assets/images/roghan_suranjan_oil_1796037933144.jpg',
      '/src/assets/images/majoon_aziz_open_1796037933606.jpg'
    ],
    'in-stock', 22
  ),
  (
    'super-arq-750', 'Arq-e-Mako & Kasni Elixir', '(500ml)', 'Digestion', 750, 1499, '500ml Glass Bottle', 'Cold & Moist (Barid Ratab)',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDdXCvhWA-ZCmMfFsP8dnQ99r2KMlI-QaYL2uF8wtZARySB3lruf2GLzSy84d_htkvsaHw9g6U1a0KCvcgpaamfyw89t6L7_7hS5S7aYCoqy-AmMkGsbsmc5ArgF1F5RNwrIXTTwFCeboiGwwX6DGX9RSVJ-59I1vfQe-8SB5M1YeYWuAsJIOz5dKlKqfP795vtXM_1FgySARyFG4rMCYCzWL9oEcwVbwlg9MTk',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDdXCvhWA-ZCmMfFsP8dnQ99r2KMlI-QaYL2uF8wtZARySB3lruf2GLzSy84d_htkvsaHw9g6U1a0KCvcgpaamfyw89t6L7_7hS5S7aYCoqy-AmMkGsbsmc5ArgF1F5RNwrIXTTwFCeboiGwwX6DGX9RSVJ-59I1vfQe-8SB5M1YeYWuAsJIOz5dKlKqfP795vtXM_1FgySARyFG4rMCYCzWL9oEcwVbwlg9MTk',
      '/src/assets/images/arq_kabiduler_bottle_1796037933272.jpg',
      '/src/assets/images/copper_distillate_arq_pour_1796038073600.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 31
  ),
  (
    'super-majoon-499', 'Majoon-e-Khas Royal Paste', '(250g)', 'Vitality', 499, 999, '250g Jar', 'Warm & Moist',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBUzblBFtUy2InYBk25vWWQA2bVHE6kIUikIMfRaTd2sGNZpzEyuCKRONzdDTE6U5q98hbef1BIGWuAD7RN5UtcRwcghrpcAfxrMJoqbrsKAtT_YZybgdiMZBTvLqC2qceJBAWpODHFPeKgHC_Ks3eHz_LJzZKJnrGURrxzpJa998wsoIpsDzlbCljp705bxwYA554lwaxoFX4-5B_bEuSdm-OD6lBEg4ZK-kn0',
    array[
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBUzblBFtUy2InYBk25vWWQA2bVHE6kIUikIMfRaTd2sGNZpzEyuCKRONzdDTE6U5q98hbef1BIGWuAD7RN5UtcRwcghrpcAfxrMJoqbrsKAtT_YZybgdiMZBTvLqC2qceJBAWpODHFPeKgHC_Ks3eHz_LJzZKJnrGURrxzpJa998wsoIpsDzlbCljp705bxwYA554lwaxoFX4-5B_bEuSdm-OD6lBEg4ZK-kn0',
      '/src/assets/images/majoon_aziz_open_1796037933606.jpg',
      '/src/assets/images/honey_saffron_closeup_1796038073989.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg'
    ],
    'in-stock', 26
  ),
  (
    'super-safoof-1499', 'Safoof-e-Mughaliz Special', '(200g)', 'Vitality', 1499, 2999, '200g Jar', 'Balanced Cooling-Moist',
    '/src/assets/images/safoof_mughaliz_powder_1796037933739.jpg',
    array[
      '/src/assets/images/safoof_mughaliz_powder_1796037933739.jpg',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDq_wTNQgFTHjd-pgwmoWP1sz9FimzeNPSGnMRXQFWdwdBJhhBsSdoUV2GrKx0tAVVe5UeSovhxMGHDVYpIeIJM9a2f_1eynqlqJRhIPpfdGAq43ebkNjGtBgZoAZB4K1r8dORYh5QZE1Ily15Jyb0YPf1O7D7f9ErkDzOrdx7yz7p06Elxhhvgv3vET-fdjAhB4W4JXyy6gyaY1Pt5AAFKi3aNYvt_IDwYPmQC',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 19
  ),
  (
    'bulk-asgandh', 'Asgandh Nagori', '(1 kg Pure)', 'Raw Herbs', 1999, null, '1 kg Airtight Pouch', 'Warm & Dry',
    '/src/assets/images/bulk_pouch_asgandh_1796033225230.jpg',
    array[
      '/src/assets/images/bulk_pouch_asgandh_1796033225230.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg',
      '/src/assets/images/safoof_mughaliz_powder_1796037933739.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg'
    ],
    'in-stock', 15
  ),
  (
    'bulk-gond-kateera', 'Gond Kateera', '(1 kg Crystal)', 'Cooling', 1999, null, '1 kg Airtight Pouch', 'Cooling & Moist (Barid Ratab)',
    '/src/assets/images/bulk_pouch_gond_kateera_1796033226368.jpg',
    array[
      '/src/assets/images/bulk_pouch_gond_kateera_1796033226368.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg',
      '/src/assets/images/jazib_dilshaan_jar_1796038027405.jpg',
      '/src/assets/images/copper_distillate_arq_pour_1796038073600.jpg'
    ],
    'in-stock', 17
  ),
  (
    'bulk-ispaghol', 'Ispaghol Husk', '(750g Pure)', 'Digestion', 1999, null, '750g Airtight Pouch', 'Cold & Moist',
    '/src/assets/images/bulk_pouch_ispaghol_1796033227309.jpg',
    array[
      '/src/assets/images/bulk_pouch_ispaghol_1796033227309.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg',
      '/src/assets/images/refill_kaplayi_pouch_1796037953767.jpg',
      '/src/assets/images/copper_distillate_arq_pour_1796038073600.jpg'
    ],
    'in-stock', 24
  ),
  (
    'bulk-kalonji', 'Kalonji Seeds', '(1 kg Pure)', 'Raw Herbs', 1999, null, '1 kg Airtight Pouch', 'Warm & Dry',
    '/src/assets/images/bulk_pouch_kalonji_1796033228520.jpg',
    array[
      '/src/assets/images/bulk_pouch_kalonji_1796033228520.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg',
      '/src/assets/images/com_fasionate_bottle_1796037933510.jpg',
      '/src/assets/images/honey_saffron_closeup_1796038073989.jpg'
    ],
    'in-stock', 28
  ),
  (
    'refill-kaplayi', 'Kaplayi Powder', '(Refill Pouch)', 'Digestion', 450, 900, '150g Refill Pouch', 'Balanced',
    '/src/assets/images/refill_kaplayi_pouch_1796037953767.jpg',
    array[
      '/src/assets/images/refill_kaplayi_pouch_1796037953767.jpg',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDmXbkXLWbBpy1yee4f5alwmwacIkNfOoBXyc-LMeE18pJIYloNFEQpqYutoapwn3imW8T3kaPJ5z7HlwM6wlnSfRAHjqqebI4raXP63_KWdxn1fJs6T_qVH4YKQ_vWUPJAsU-M_yLhYVQRKPdJcn7lsQiAgwu-pu4gqWgq6Kog-jU-RwasCGYfAdVFTz3_66fmFURuihh88awRP6HPewVMuWMG_f3mpcEucDIg',
      '/src/assets/images/jujubid_relief_jar_1796037931883.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg'
    ],
    'in-stock', 40
  ),
  (
    'refill-chirayta', 'Chirayta Tablets', '(Refill Bottle)', 'Immunity', 375, 750, '60 Tablets Refill', 'Cooling Bitter',
    '/src/assets/images/refill_chirayta_bottle_1796037954726.jpg',
    array[
      '/src/assets/images/refill_chirayta_bottle_1796037954726.jpg',
      '/src/assets/images/qurs_masiget_tablets_1796037933038.jpg',
      '/src/assets/images/refill_neem_bundle_1796037955099.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'in-stock', 33
  ),
  (
    'refill-neem', 'Neem Leaf Extract', '(PACK 1,999)', 'Immunity', 999, 1999, '3-Pack Refill Bundle', 'Cold & Dry',
    '/src/assets/images/refill_neem_bundle_1796037955099.jpg',
    array[
      '/src/assets/images/refill_neem_bundle_1796037955099.jpg',
      '/src/assets/images/refill_chirayta_bottle_1796037954726.jpg',
      '/src/assets/images/jin_dantiyan_manjan_1796037933739.jpg',
      '/src/assets/images/unani_raw_roots_tray_1796038071365.jpg'
    ],
    'in-stock', 21
  ),
  (
    'refill-triphala', 'Triphala Churna', '(Refill Jar)', 'Digestion', 420, 840, '200g Refill Jar', 'Balanced (Motadil)',
    '/src/assets/images/refill_triphala_jar_1796037954681.jpg',
    array[
      '/src/assets/images/refill_triphala_jar_1796037954681.jpg',
      '/src/assets/images/safoof_mughaliz_powder_1796037933739.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg'
    ],
    'in-stock', 37
  ),
  (
    'upcoming-jawarish-kamal', 'Jawarish Kamal & Murakkab', '(200g)', 'Digestion', 1250, null, '200g Jar', 'Warm & Balanced',
    '/src/assets/images/upcoming_jawarish_jar_1796037955811.jpg',
    array[
      '/src/assets/images/upcoming_jawarish_jar_1796037955811.jpg',
      '/src/assets/images/majoon_aziz_open_1796037933606.jpg',
      '/src/assets/images/botanical_herbs_mortar_1796038070356.jpg',
      '/src/assets/images/honey_saffron_closeup_1796038073989.jpg'
    ],
    'upcoming', 0
  ),
  (
    'upcoming-habb-supar', 'Habb-e-Supar Control', '(60 Tabs)', 'Immunity', 980, null, '60 Tablets Bottle', 'Cold & Dry',
    '/src/assets/images/upcoming_habb_supar_1796038070290.jpg',
    array[
      '/src/assets/images/upcoming_habb_supar_1796038070290.jpg',
      '/src/assets/images/qurs_masiget_tablets_1796037933038.jpg',
      '/src/assets/images/refill_chirayta_bottle_1796037954726.jpg',
      '/src/assets/images/amber_bottle_back_seal_1796038071981.jpg'
    ],
    'upcoming', 0
  ),
  (
    'upcoming-rogni-musaffi', 'Rogni Musaffi-e-Khun', '(100ml)', 'Immunity', 1450, null, '100ml Sealed Jar', 'Cooling Purifier',
    '/src/assets/images/upcoming_musaffi_bottle_1796037966949.jpg',
    array[
      '/src/assets/images/upcoming_musaffi_bottle_1796037966949.jpg',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBrBq1vJy3JUwWdCwJmP77X-aPEeakPLcXL2pzC6okBKZkzeUZGJG5ua4IP2iqgXRKSoDOUggzNCRnFZBF_MB2l3uhEB4ovEytHvMj0OD9EoQXdJ1lB2LhndPwUR1RmDUhdQJ6t1xkRk3qxRokRFWs1QyDWJ5aaFkxuMqRAhTiZ31AG4XH2SQrkrSIXTXjG2LJVzOBCBzTXEMDtjebwjqnVvqCF2Fu56-dwlTht',
      '/src/assets/images/jujubid_relief_jar_1796037931883.jpg',
      '/src/assets/images/refill_neem_bundle_1796037955099.jpg'
    ],
    'upcoming', 0
  )
on conflict (id) do update set
  title = excluded.title,
  subtitle = excluded.subtitle,
  category = excluded.category,
  price = excluded.price,
  original_price = excluded.original_price,
  pack_size = excluded.pack_size,
  mizaj = excluded.mizaj,
  image_url = case when coalesce(public.products.image_url, '') = '' then excluded.image_url else public.products.image_url end,
  images = case when coalesce(array_length(public.products.images, 1), 0) = 0 then excluded.images else public.products.images end,
  stock_status = excluded.stock_status,
  stock_count = excluded.stock_count;

-- Seed normalized product_images rows for any product that doesn't have custom rows yet
insert into public.product_images (product_id, image_url, alt_text, is_main, sort_order)
select
  p.id,
  u.img_url,
  p.title || ' — View ' || (u.ord)::text,
  (u.ord = 1),
  (u.ord - 1)::integer
from public.products p
cross join lateral unnest(p.images) with ordinality as u(img_url, ord)
where not exists (
  select 1 from public.product_images pi where pi.product_id = p.id
);

-- ============================================================================
-- 8. ADVANCED PRODUCT MANAGEMENT (Variations, Subcategories, Videos, SKU, Digital)
-- ============================================================================

alter table public.products
  add column if not exists product_type text not null default 'simple'
    check (product_type in ('simple', 'variable', 'digital')),
  add column if not exists subcategory text not null default '',
  add column if not exists sku text,
  add column if not exists barcode text,
  add column if not exists tags text[] not null default '{}',
  add column if not exists related_product_ids text[] not null default '{}',
  add column if not exists video_urls text[] not null default '{}',
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_digital boolean not null default false,
  add column if not exists digital_download_url text,
  add column if not exists digital_file_name text;

create unique index if not exists idx_products_sku_unique
  on public.products (sku)
  where sku is not null and btrim(sku) <> '';

create index if not exists idx_products_barcode
  on public.products (barcode)
  where barcode is not null and btrim(barcode) <> '';

create index if not exists idx_products_featured
  on public.products (is_featured)
  where is_featured = true;

create index if not exists idx_products_tags
  on public.products using gin (tags);

-- Categories & Subcategories Table
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references public.product_categories(id) on delete set null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Product Variations (Size, Color, Price, Stock, SKU)
create table if not exists public.product_variations (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  size text,
  color text,
  price integer check (price is null or price >= 0),
  stock_count integer not null default 0 check (stock_count >= 0),
  sku text,
  barcode text,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_variations_product_id
  on public.product_variations(product_id);

-- Product Video Gallery Table
create table if not exists public.product_videos (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  video_url text not null,
  title text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_videos_product_id
  on public.product_videos(product_id, sort_order);

-- RLS Policies for New Product Management Tables
alter table public.product_categories enable row level security;
alter table public.product_variations enable row level security;
alter table public.product_videos enable row level security;

drop policy if exists "Public can read categories" on public.product_categories;
create policy "Public can read categories"
  on public.product_categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage categories" on public.product_categories;
create policy "Admins can manage categories"
  on public.product_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can read product variations" on public.product_variations;
create policy "Public can read product variations"
  on public.product_variations for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage product variations" on public.product_variations;
create policy "Admins can manage product variations"
  on public.product_variations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can read product videos" on public.product_videos;
create policy "Public can read product videos"
  on public.product_videos for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage product videos" on public.product_videos;
create policy "Admins can manage product videos"
  on public.product_videos for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.product_categories, public.product_variations, public.product_videos to anon, authenticated;
grant insert, update, delete on public.product_categories, public.product_variations, public.product_videos to authenticated;

-- ============================================================================
-- 9. SHOPPING CART FEATURES (Wishlist, Save for Later, Compare, Recently Viewed, Abandoned Cart)
-- ============================================================================

-- Wishlist
create table if not exists public.user_wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_user_wishlists_user_id
  on public.user_wishlists(user_id);

-- Save for Later
create table if not exists public.saved_for_later (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  title text not null,
  price integer not null check (price >= 0),
  original_price integer,
  image text,
  pack_size text,
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_saved_for_later_user_id
  on public.saved_for_later(user_id);

-- Compare Products
create table if not exists public.product_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_product_comparisons_user_id
  on public.product_comparisons(user_id);

-- Recently Viewed Products
create table if not exists public.recently_viewed_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_recently_viewed_user_time
  on public.recently_viewed_products(user_id, viewed_at desc);

-- Abandoned Cart Recovery
create table if not exists public.abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null default 0 check (subtotal >= 0),
  item_count integer not null default 0 check (item_count >= 0),
  recovered boolean not null default false,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id)
);

create index if not exists idx_abandoned_carts_email
  on public.abandoned_carts(lower(email));

create index if not exists idx_abandoned_carts_unrecovered
  on public.abandoned_carts(recovered, last_activity_at desc)
  where recovered = false;

-- RLS Policies
alter table public.user_wishlists enable row level security;
alter table public.saved_for_later enable row level security;
alter table public.product_comparisons enable row level security;
alter table public.recently_viewed_products enable row level security;
alter table public.abandoned_carts enable row level security;

drop policy if exists "Users manage own wishlist" on public.user_wishlists;
create policy "Users manage own wishlist"
  on public.user_wishlists for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own saved for later" on public.saved_for_later;
create policy "Users manage own saved for later"
  on public.saved_for_later for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own comparisons" on public.product_comparisons;
create policy "Users manage own comparisons"
  on public.product_comparisons for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own recently viewed" on public.recently_viewed_products;
create policy "Users manage own recently viewed"
  on public.recently_viewed_products for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own abandoned cart" on public.abandoned_carts;
create policy "Users manage own abandoned cart"
  on public.abandoned_carts for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins can view abandoned carts" on public.abandoned_carts;
create policy "Admins can view abandoned carts"
  on public.abandoned_carts for select
  to authenticated
  using (public.is_admin());

grant select, insert, update, delete on
  public.user_wishlists,
  public.saved_for_later,
  public.product_comparisons,
  public.recently_viewed_products,
  public.abandoned_carts
to authenticated;

-- ============================================================================
-- 10. CHECKOUT FEATURES (Billing, Order Notes, Coupons, Tax, Shipping Zones)
-- ============================================================================

alter table public.orders
  add column if not exists customer_email text,
  add column if not exists tax integer not null default 0 check (tax >= 0),
  add column if not exists coupon_code text,
  add column if not exists order_notes text,
  add column if not exists billing_name text,
  add column if not exists billing_phone text,
  add column if not exists billing_city text,
  add column if not exists billing_address text,
  add column if not exists is_guest boolean not null default false;

create index if not exists idx_orders_customer_email
  on public.orders(lower(customer_email))
  where customer_email is not null;

-- Coupons Table
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  value integer not null check (value > 0),
  min_order integer not null default 0 check (min_order >= 0),
  max_uses integer,
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  description text not null default '',
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Seed Default Store Coupons
insert into public.coupons (code, discount_type, value, min_order, active, description)
values
  ('HIKMAT10', 'percent', 10, 0, true, 'Welcome 10% off all Unani herbal formulations'),
  ('MATAB15', 'percent', 15, 2500, true, '15% off orders above Rs. 2,500'),
  ('SHIFA300', 'fixed', 300, 1500, true, 'Flat Rs. 300 off orders above Rs. 1,500')
on conflict (code) do nothing;

-- Tax Settings Table
create table if not exists public.tax_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  rate_percent numeric(5, 2) not null default 5.00 check (rate_percent >= 0 and rate_percent <= 100),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.tax_settings (name, rate_percent, active)
values ('Standard GST', 5.00, true)
on conflict (name) do nothing;

-- Shipping Zones & Rates Table
create table if not exists public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  zone_name text not null unique,
  cities text[] not null default '{}',
  base_fee integer not null default 200 check (base_fee >= 0),
  free_shipping_threshold integer not null default 2000 check (free_shipping_threshold >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.shipping_zones (zone_name, cities, base_fee, free_shipping_threshold, active)
values
  ('Lahore Local', array['Lahore'], 150, 2000, true),
  ('Major Cities', array['Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan'], 200, 2000, true),
  ('Nationwide', array['*'], 250, 2000, true)
on conflict (zone_name) do nothing;

-- RLS Policies & Grants
alter table public.coupons enable row level security;
alter table public.tax_settings enable row level security;
alter table public.shipping_zones enable row level security;

drop policy if exists "Public can read active coupons" on public.coupons;
create policy "Public can read active coupons"
  on public.coupons for select
  to anon, authenticated
  using (active = true);

drop policy if exists "Admins can manage coupons" on public.coupons;
create policy "Admins can manage coupons"
  on public.coupons for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can read tax settings" on public.tax_settings;
create policy "Public can read tax settings"
  on public.tax_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage tax settings" on public.tax_settings;
create policy "Admins can manage tax settings"
  on public.tax_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can read shipping zones" on public.shipping_zones;
create policy "Public can read shipping zones"
  on public.shipping_zones for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage shipping zones" on public.shipping_zones;
create policy "Admins can manage shipping zones"
  on public.shipping_zones for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.coupons, public.tax_settings, public.shipping_zones to anon, authenticated;
grant insert, update, delete on public.coupons, public.tax_settings, public.shipping_zones to authenticated;

-- ============================================================================
-- 11. PAYMENT GATEWAY FEATURES (COD, Bank, Cards, PayPal, Stripe, JazzCash, Easypaisa, International)
-- ============================================================================

alter table public.orders
  add column if not exists payment_gateway text not null default 'cod'
    check (payment_gateway in ('cod', 'bank_transfer', 'card', 'paypal', 'stripe', 'jazzcash', 'easypaisa', 'international')),
  add column if not exists payment_status text not null default 'pending'
    check (payment_status in ('pending', 'awaiting_verification', 'paid', 'failed', 'refunded')),
  add column if not exists payment_reference text,
  add column if not exists payment_currency text not null default 'PKR',
  add column if not exists converted_amount numeric(12, 2);

-- Payment Gateways Configuration Table (never store raw secret keys here)
create table if not exists public.payment_gateways (
  id text primary key check (id in ('cod', 'bank_transfer', 'card', 'paypal', 'stripe', 'jazzcash', 'easypaisa', 'international')),
  display_name text not null,
  description text not null default '',
  instructions text not null default '',
  account_title text,
  account_number text,
  iban_or_swift text,
  supports_international boolean not null default false,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Seed All 8 Payment Gateways
insert into public.payment_gateways
  (id, display_name, description, instructions, account_title, account_number, iban_or_swift, supports_international, enabled, sort_order)
values
  ('cod', 'Cash on Delivery (COD)', 'Pay in cash when your herbal parcel arrives', 'Available nationwide across Pakistan.', 'Karar Matab Dawakhana', null, null, false, true, 1),
  ('bank_transfer', 'Direct Bank Transfer', 'Meezan Bank transfer with TID verification', 'Transfer the total amount and enter your Transaction ID.', 'Karar Matab Dawakhana', '0214-0105911821', 'PK18MEZN0002140105911821', false, true, 2),
  ('card', 'Credit / Debit Cards', 'Visa, Mastercard & UnionPay cards', 'Secure encrypted card payment authorization.', 'Karar Matab Dawakhana', null, null, true, true, 3),
  ('paypal', 'PayPal', 'Fast international payment in USD', 'Pay via PayPal and enter your PayPal Transaction ID.', 'Karar Matab Dawakhana', 'payments@kararmatab.com', null, true, true, 4),
  ('stripe', 'Stripe', 'Global card & wallet checkout (Apple/Google Pay)', 'Complete checkout via Stripe in USD / GBP / EUR.', 'Karar Matab Dawakhana', null, null, true, true, 5),
  ('jazzcash', 'JazzCash', 'Mobile wallet instant transfer in PKR', 'Send payment to our JazzCash wallet and enter TID.', 'Karar Matab Dawakhana', '0305-8886882', null, false, true, 6),
  ('easypaisa', 'Easypaisa', 'Mobile wallet instant transfer in PKR', 'Send payment to our Easypaisa wallet and enter TID.', 'Karar Matab Dawakhana', '0305-8886882', null, false, true, 7),
  ('international', 'International Payments', 'SWIFT / Wise / Foreign Currency (USD, GBP, EUR, AED, SAR)', 'Transfer via Wise or SWIFT and submit reference ID.', 'Karar Matab Dawakhana', '0214-0105911821', 'MEZNPKKA', true, true, 8)
on conflict (id) do update set
  display_name = excluded.display_name,
  description = excluded.description,
  instructions = excluded.instructions,
  supports_international = excluded.supports_international,
  enabled = excluded.enabled,
  sort_order = excluded.sort_order;

-- Payment Transactions Log (Masked References Only — NO raw card numbers or CVV)
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_code text not null references public.orders(order_code) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  gateway text not null references public.payment_gateways(id),
  currency text not null default 'PKR',
  amount_pkr integer not null check (amount_pkr >= 0),
  converted_amount numeric(12, 2),
  reference_id text,
  card_last4 text check (card_last4 is null or char_length(card_last4) = 4),
  status text not null default 'pending' check (status in ('pending', 'awaiting_verification', 'paid', 'failed', 'refunded')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_transactions_order_code
  on public.payment_transactions(order_code);

create index if not exists idx_payment_transactions_user_id
  on public.payment_transactions(user_id);

create index if not exists idx_payment_transactions_status
  on public.payment_transactions(status, created_at desc);

-- RLS Policies & Grants
alter table public.payment_gateways enable row level security;
alter table public.payment_transactions enable row level security;

drop policy if exists "Public can read enabled payment gateways" on public.payment_gateways;
create policy "Public can read enabled payment gateways"
  on public.payment_gateways for select
  to anon, authenticated
  using (enabled = true);

drop policy if exists "Admins can manage payment gateways" on public.payment_gateways;
create policy "Admins can manage payment gateways"
  on public.payment_gateways for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users can view own payment transactions" on public.payment_transactions;
create policy "Users can view own payment transactions"
  on public.payment_transactions for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can log own payment transaction" on public.payment_transactions;
create policy "Users can log own payment transaction"
  on public.payment_transactions for insert
  to authenticated
  with check (user_id is null or auth.uid() = user_id);

drop policy if exists "Admins can update payment transactions" on public.payment_transactions;
create policy "Admins can update payment transactions"
  on public.payment_transactions for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.payment_gateways to anon, authenticated;
grant insert, update, delete on public.payment_gateways to authenticated;
grant select, insert, update on public.payment_transactions to authenticated;

-- ============================================================================
-- 12. SHIPPING & DELIVERY MANAGEMENT SYSTEM (Zones, Methods, Rates, Shipments)
--     Full standalone migration: supabase/migrations/20261226_shipping_management.sql
--     MySQL 8.0+ migration:      database/mysql_shipping_migration.sql
-- ============================================================================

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

alter table public.shipping_zones
  add column if not exists countries text[] not null default array['Pakistan'],
  add column if not exists provinces text[] not null default array['*'],
  add column if not exists allowed_methods text[] not null default array['free_shipping','flat_rate','city_based','weight_based'],
  add column if not exists estimated_days_min integer not null default 2,
  add column if not exists estimated_days_max integer not null default 5,
  add column if not exists priority integer not null default 50,
  add column if not exists updated_at timestamptz not null default now();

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

create table if not exists public.shipping_zone_cities (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones(id) on delete cascade,
  country text not null default 'Pakistan',
  province text not null default '*',
  city text not null,
  created_at timestamptz not null default now(),
  unique (zone_id, country, city)
);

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

-- ============================================================================
-- 13. CUSTOMER ACCOUNT MANAGEMENT SYSTEM (Profile, Addresses, Returns, Invoices)
--     Full standalone migration: supabase/migrations/20261226_customer_account_management.sql
--     MySQL 8.0+ migration:      database/mysql_customer_account_migration.sql
-- ============================================================================

alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists date_of_birth date,
  add column if not exists gender text check (gender is null or gender in ('Male', 'Female', 'Other', 'Prefer not to say')),
  add column if not exists email_verified boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

alter table public.addresses
  add column if not exists country text not null default 'Pakistan',
  add column if not exists province text default 'Punjab',
  add column if not exists postal_code text default '',
  add column if not exists is_default_shipping boolean not null default false,
  add column if not exists is_default_billing boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.return_policy_settings (
  id text primary key default 'default',
  return_window_days integer not null default 14 check (return_window_days >= 0 and return_window_days <= 365),
  allow_partial_returns boolean not null default true,
  require_description boolean not null default true,
  require_refund_confirmation boolean not null default true,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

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
    status in ('Pending','Approved','Rejected','Return Requested','Product Received','Refund Processing','Refunded')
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

create table if not exists public.return_status_history (
  id text primary key,
  return_request_id text not null references public.return_requests(id) on delete cascade,
  status text not null check (
    status in ('Pending','Approved','Rejected','Return Requested','Product Received','Refund Processing','Refunded')
  ),
  note text not null default '',
  changed_by text not null default 'customer',
  created_at timestamptz not null default now()
);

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



-- ============================================================================
-- SECTION 14: Enterprise eCommerce Admin Dashboard
-- ============================================================================

alter table public.products
  add column if not exists min_stock_threshold integer not null default 5 check (min_stock_threshold >= 0),
  add column if not exists cost_price integer check (cost_price is null or cost_price >= 0);

alter table public.profiles
  add column if not exists account_status text not null default 'active' check (account_status in ('active', 'suspended', 'blocked')),
  add column if not exists admin_notes text;

create table if not exists public.admin_settings (
  id text primary key default 'default',
  store_name text not null default 'Karar Matab',
  contact_email text not null default 'support@kararmatab.com',
  contact_phone text not null default '+92 300 0000000',
  currency text not null default 'PKR',
  default_low_stock_threshold integer not null default 5 check (default_low_stock_threshold >= 0),
  tax_rate_percent numeric(5,2) not null default 0.00 check (tax_rate_percent >= 0 and tax_rate_percent <= 100),
  enable_dark_mode_default boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_managed_customers (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text not null default '',
  city text not null default 'Lahore',
  address text not null default '',
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'blocked')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id text primary key,
  actor_email text not null,
  action text not null,
  entity_type text not null check (entity_type in ('order','product','inventory','customer','refund','shipping','settings','category','report')),
  entity_id text not null default '',
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
