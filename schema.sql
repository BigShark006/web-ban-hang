-- Chạy toàn bộ nội dung này trong Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(12,2) not null default 0,
  category text not null default 'Khác',
  image_url text not null,
  shopee_url text not null,
  tiktok_url text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

-- Không tạo policy public cho bảng products.
-- Các thao tác database đi qua API server bằng SUPABASE_SERVICE_ROLE_KEY.

-- Tạo Storage bucket:
-- Supabase Dashboard > Storage > New bucket
-- Name: products
-- Public bucket: ON
