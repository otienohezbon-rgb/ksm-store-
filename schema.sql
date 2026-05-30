-- ============================================================
--  KSM.store — Full Supabase Schema (v2 with Live Feed)
--  Run this entire file in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ── VENDORS ──────────────────────────────────────────────────
create table if not exists vendors (
  id            bigint primary key generated always as identity,
  name          text not null,
  category      text,
  icon          text default '🏪',
  whatsapp      text,
  product_count int default 0,
  rating        numeric(3,1) default 4.5,
  verified      boolean default false,
  active        boolean default true,
  created_at    timestamptz default now()
);

-- ── PRODUCTS ─────────────────────────────────────────────────
create table if not exists products (
  id            bigint primary key generated always as identity,
  name          text not null,
  price         numeric(12,2) not null,
  category      text not null,
  description   text,
  image         text default '🛍️',
  badge         text default '',
  rating        numeric(3,1) default 4.5,
  reviews       int default 0,
  vendor_id     bigint references vendors(id) on delete set null,
  vendor_name   text,
  active        boolean default true,
  created_at    timestamptz default now()
);

-- ── FEED POSTS ───────────────────────────────────────────────
create table if not exists feed_posts (
  id            bigint primary key generated always as identity,
  vendor_name   text not null,
  vendor_icon   text default '🏪',
  product_name  text,
  caption       text not null,
  category      text default 'General',
  price         numeric(12,2) default 0,
  media_type    text default 'image',   -- 'image' | 'video'
  media_emoji   text default '🛍️',
  image_url     text,                   -- URL from Supabase Storage
  video_url     text,                   -- URL from Supabase Storage
  color1        text default '#1A1A1A', -- gradient colour 1 (fallback bg)
  color2        text default '#3D2B1F', -- gradient colour 2
  likes         int default 0,
  comments      int default 0,
  shares        int default 0,
  is_promoted   boolean default false,  -- paid promotion flag
  status        text default 'pending', -- 'pending' | 'approved' | 'rejected'
  created_at    timestamptz default now()
);

-- ── ORDERS ───────────────────────────────────────────────────
create table if not exists orders (
  id                bigint primary key generated always as identity,
  items             jsonb not null,
  total_amount      numeric(12,2) not null,
  buyer_name        text,
  buyer_phone       text,
  delivery_location text,
  status            text default 'pending',
  created_at        timestamptz default now()
);

-- ── VENDOR APPLICATIONS ──────────────────────────────────────
create table if not exists vendor_applications (
  id            bigint primary key generated always as identity,
  business_name text not null,
  phone         text not null,
  category      text,
  description   text,
  status        text default 'pending',
  created_at    timestamptz default now()
);

-- ── STORAGE BUCKET ───────────────────────────────────────────
-- Creates a public bucket for vendor media uploads
insert into storage.buckets (id, name, public)
  values ('ksm-media', 'ksm-media', true)
  on conflict (id) do nothing;

-- Allow anyone to upload to the bucket (vendors post media)
create policy "Anyone can upload media"
  on storage.objects for insert
  with check (bucket_id = 'ksm-media');

-- Allow public read of all media
create policy "Public can read media"
  on storage.objects for select
  using (bucket_id = 'ksm-media');

-- ── ROW LEVEL SECURITY ───────────────────────────────────────
alter table products          enable row level security;
alter table vendors           enable row level security;
alter table feed_posts        enable row level security;
alter table orders            enable row level security;
alter table vendor_applications enable row level security;

-- Products: public read
create policy "Public can read active products"
  on products for select using (active = true);

-- Vendors: public read
create policy "Public can read active vendors"
  on vendors for select using (active = true);

-- Feed: public read approved posts; anyone can insert (pending review)
create policy "Public can read approved feed posts"
  on feed_posts for select using (status = 'approved');

create policy "Anyone can submit a feed post"
  on feed_posts for insert with check (true);

-- Orders & applications: insert only
create policy "Anyone can place an order"
  on orders for insert with check (true);

create policy "Anyone can apply as vendor"
  on vendor_applications for insert with check (true);

-- ── REALTIME ─────────────────────────────────────────────────
alter publication supabase_realtime add table products;
alter publication supabase_realtime add table feed_posts;

-- ── SEED VENDORS ─────────────────────────────────────────────
insert into vendors (name, category, icon, rating, product_count, verified) values
  ('TechHub Kisumu',    'Electronics',   '💻', 4.7, 34, true),
  ('Lake Fresh Vendors','Food & Fish',   '🐟', 4.9, 18, true),
  ('Kisumu Threads',    'Fashion',       '👗', 4.6, 62, true),
  ('Afro Naturals KE',  'Beauty',        '🌿', 4.8, 27, true),
  ('GreenPower Kisumu', 'Electronics',   '☀️', 4.7, 11, false),
  ('Mama Furniture',    'Home & Living', '🛋️', 4.6, 23, true);

-- ── SEED PRODUCTS ────────────────────────────────────────────
insert into products (name, price, category, description, image, badge, rating, reviews, vendor_name) values
  ('Samsung Galaxy A55', 42000, 'Electronics',     '6.6" AMOLED, 50MP camera, 5000mAh battery',         '📱', 'HOT',       4.7, 38,  'TechHub Kisumu'),
  ('Men''s Linen Suit',  3800,  'Fashion',          'Premium linen blend, perfect for formal & casual',  '👔', 'NEW',       4.5, 21,  'Kisumu Threads'),
  ('Fresh Tilapia (1kg)',480,   'Food & Groceries', 'Straight from Lake Victoria, cleaned & ready',      '🐟', 'FRESH',     4.9, 104, 'Lake Fresh Vendors'),
  ('Ankara Print Sofa',  28500, 'Home & Living',    '3+2+1 seater, bold Ankara fabric, solid wood',      '🛋️', '',          4.6, 15,  'Mama Furniture'),
  ('Natural Shea Butter',650,   'Beauty',           '100% pure, unrefined, for skin & hair',             '🧴', 'ORGANIC',   4.8, 63,  'Afro Naturals KE'),
  ('Football Boots Nike',4200,  'Sports',           'Firm ground boots, sizes 38–46 available',          '⚽', '',          4.4, 29,  'SportZone KSM'),
  ('Solar Home Kit 200W',18500, 'Electronics',      'Lights 4 rooms + charges phones, battery included', '☀️', 'SAVE',      4.7, 44,  'GreenPower Kisumu'),
  ('Kitenge Dress',      1800,  'Fashion',          'Hand-tailored, all sizes & custom colors available','👗', 'BESTSELLER',4.8, 57,  'Kisumu Threads'),
  ('Maize Flour 2kg',    210,   'Food & Groceries', 'Sifted, fine grade, direct from miller',            '🌽', '',          4.6, 88,  'Mama Mboga Store'),
  ('Boda Boda Helmet',   1200,  'Motors',           'DOT approved, full-face, multiple colors',          '🪖', 'SAFETY',    4.3, 19,  'Road King Spares'),
  ('Plumbing Services',  800,   'Services',         'Same-day service, leaks, installations & more',     '🔧', 'VERIFIED',  4.9, 72,  'Fundi Express KSM'),
  ('Bluetooth Speaker',  3500,  'Electronics',      'Waterproof, 12hr battery, deep bass',               '🔊', '',          4.5, 33,  'TechHub Kisumu');

-- ── SEED FEED POSTS ──────────────────────────────────────────
insert into feed_posts (vendor_name, vendor_icon, product_name, caption, category, price, media_type, media_emoji, color1, color2, likes, comments, shares, is_promoted, status) values
  ('TechHub Kisumu',    '💻', 'Samsung Galaxy A55',  '🔥 Just arrived! Samsung Galaxy A55 — 50MP camera, AMOLED display. Only KSh 42,000. DM to order! #TechKisumu #Samsung',        'Electronics',   42000, 'image', '📱', '#1A1A2E', '#16213E', 47,  12, 8,  true,  'approved'),
  ('Kisumu Threads',    '👗', 'Kitenge Dress',        '✨ New Kitenge collection just dropped! Hand-tailored, all sizes. KSh 1,800. Visit Mega Plaza! #KitengeKisumu #AfricanFashion',  'Fashion',       1800,  'image', '👗', '#7B2D8B', '#C2185B', 93,  31, 22, false, 'approved'),
  ('Lake Fresh Vendors','🐟', 'Fresh Tilapia 1kg',   '🌊 Freshest tilapia from Lake Victoria! Cleaned & ready. KSh 480/kg. Order via WhatsApp! #LakeVictoria #FreshFish',            'Food & Groceries',480, 'video', '🐟', '#006994', '#0097A7', 128, 45, 37, true,  'approved'),
  ('Afro Naturals KE',  '🌿', 'Natural Shea Butter', '🌿 100% pure unrefined Shea Butter — perfect for skin & hair. KSh 650 only! #NaturalBeauty #OrganicKE',                       'Beauty',        650,   'image', '🧴', '#2E7D32', '#558B2F', 74,  18, 14, false, 'approved'),
  ('GreenPower Kisumu', '☀️', 'Solar Home Kit 200W', '⚡ Solar Home Kit 200W — lights 4 rooms + charges phones! KSh 18,500 with installation. #SolarKisumu #GreenEnergy',            'Electronics',   18500, 'video', '☀️', '#E65100', '#F57C00', 212, 67, 89, true,  'approved'),
  ('Mama Furniture',    '🛋️', 'Ankara Sofa Set',     '🏠 Ankara print sofa sets — bold & durable. 3+2+1 seater KSh 28,500. Custom orders welcome! #KisumuFurniture',               'Home & Living', 28500, 'image', '🛋️', '#4E342E', '#6D4C41', 56,  9,  11, false, 'approved');

-- ── V3 ADDITIONS: Vendor Auth + Images ───────────────────────
-- Run these if upgrading from v2 schema

alter table vendors add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
alter table vendors add column if not exists email text;
alter table vendors add column if not exists phone text;
alter table products add column if not exists images jsonb default '[]';

-- Allow authenticated vendors to manage their own products
create policy "Vendors can insert their own products"
  on products for insert with check (
    exists (select 1 from vendors where auth_user_id = auth.uid() and name = vendor_name)
  );

create policy "Vendors can update their own products"
  on products for update using (
    exists (select 1 from vendors where auth_user_id = auth.uid() and name = vendor_name)
  );

-- Allow vendors to read their own full profile
create policy "Vendors can read own profile"
  on vendors for select using (auth_user_id = auth.uid() or active = true);

-- Allow new vendor sign-ups to insert their profile
create policy "New vendors can create profile"
  on vendors for insert with check (auth_user_id = auth.uid());

-- ── ADMIN POLICIES (v3) ───────────────────────────────────────
-- Allow admin service role to do everything
-- (Use the SERVICE_ROLE key — never expose in frontend)

-- Allow updating vendor application status
create policy "Admin can update application status"
  on vendor_applications for update
  using (true);

-- Allow updating vendor active/verified status  
create policy "Admin can update vendors"
  on vendors for update
  using (true);

-- Allow admin to delete vendors
create policy "Admin can delete vendors"
  on vendors for delete
  using (true);

-- Allow admin to update feed post status
create policy "Admin can update feed posts"
  on feed_posts for update
  using (true);

-- Allow admin to delete feed posts
create policy "Admin can delete feed posts"
  on feed_posts for delete
  using (true);

-- Allow reading all applications (admin needs to see all)
create policy "Admin can read all applications"
  on vendor_applications for select
  using (true);

-- ── V4 ADDITIONS: Reviews, Analytics, Loyalty ────────────────

-- Product Reviews
create table if not exists product_reviews (
  id            bigint primary key generated always as identity,
  product_id    bigint references products(id) on delete cascade,
  product_name  text,
  reviewer_name text not null,
  rating        int not null check (rating between 1 and 5),
  comment       text,
  helpful       int default 0,
  verified      boolean default false,
  status        text default 'approved', -- 'pending' | 'approved' | 'rejected'
  created_at    timestamptz default now()
);

-- Analytics Events
create table if not exists analytics_events (
  id            bigint primary key generated always as identity,
  event_name    text not null,
  event_data    jsonb,
  session_id    text,
  referral_code text,
  user_agent    text,
  created_at    timestamptz default now()
);

-- Flash Deals (manage from admin)
create table if not exists flash_deals (
  id             bigint primary key generated always as identity,
  product_id     bigint references products(id),
  original_price numeric(12,2),
  sale_price     numeric(12,2),
  discount_pct   int,
  stock_limit    int default 10,
  starts_at      timestamptz default now(),
  ends_at        timestamptz,
  active         boolean default true
);

-- RLS for new tables
alter table product_reviews    enable row level security;
alter table analytics_events   enable row level security;
alter table flash_deals        enable row level security;

create policy "Public can read approved reviews"    on product_reviews  for select using (status = 'approved');
create policy "Anyone can submit a review"          on product_reviews  for insert with check (true);
create policy "Anyone can log analytics"            on analytics_events for insert with check (true);
create policy "Public can read active flash deals"  on flash_deals      for select using (active = true);

-- Realtime for reviews
alter publication supabase_realtime add table product_reviews;
