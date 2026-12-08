-- ============================================================
-- 小家食堂 (Home Kitchen Menu) - Supabase 数据库初始化脚本
-- 使用方式：在 Supabase 控制台 -> SQL Editor 中粘贴全部内容并点击 Run
-- ============================================================

-- 1. 菜品分类表
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text not null default '🍱',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. 菜品表
create table if not exists public.dishes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text not null default '',
  image_url text not null default '',
  tags text[] not null default '{}',
  cook_time integer not null default 20,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. 菜品食材与重量表
create table if not exists public.dish_ingredients (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references public.dishes(id) on delete cascade,
  name text not null,
  amount numeric,
  unit text not null default 'g',
  note text not null default ''
);

-- 4. 点菜订单表
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null,
  diners_count integer not null default 2,
  meal_date text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'preparing', 'done')),
  created_at timestamptz not null default now()
);

-- 5. 点菜明细表（包含下单时的食材快照，便于精准生成买菜清单）
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  dish_id uuid references public.dishes(id) on delete set null,
  dish_name text not null,
  dish_image text not null default '',
  quantity integer not null default 1,
  ingredients_snapshot jsonb not null default '[]'::jsonb
);

-- 索引优化
create index if not exists idx_dishes_category on public.dishes(category_id);
create index if not exists idx_dish_ingredients_dish on public.dish_ingredients(dish_id);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_orders_created on public.orders(created_at desc);

-- 开启行级安全 (RLS)
alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.dish_ingredients enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- 显式授予角色表级权限（适配新版 Supabase 更严格的默认权限）
grant usage on schema public to anon, authenticated, service_role;
grant select on public.categories, public.dishes, public.dish_ingredients to anon, authenticated;
grant insert on public.orders, public.order_items to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- 公开只读策略（前台点菜访问；后台增删改由 Next.js 服务端使用 service_role 执行）
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);

drop policy if exists "Public read dishes" on public.dishes;
create policy "Public read dishes" on public.dishes for select using (true);

drop policy if exists "Public read ingredients" on public.dish_ingredients;
create policy "Public read ingredients" on public.dish_ingredients for select using (true);

-- 允许前台提交订单（若全部走服务端 API 则由 service_role 写入，此策略作兜底）
drop policy if exists "Public insert orders" on public.orders;
create policy "Public insert orders" on public.orders for insert with check (true);

drop policy if exists "Public insert order items" on public.order_items;
create policy "Public insert order items" on public.order_items for insert with check (true);

-- 创建菜品图片存储桶（公开可读）
insert into storage.buckets (id, name, public)
values ('dish-images', 'dish-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read dish images" on storage.objects;
create policy "Public read dish images"
on storage.objects for select
using (bucket_id = 'dish-images');

-- 插入初始默认分类（仅在分类表为空时）
insert into public.categories (name, icon, sort_order)
select * from (values
  ('招牌硬菜', '🍲', 1),
  ('家常小炒', '🍳', 2),
  ('爽口凉菜', '🥗', 3),
  ('暖心汤羹', '🥣', 4),
  ('主食点心', '🍚', 5),
  ('特调饮品', '🍵', 6)
) as v(name, icon, sort_order)
where not exists (select 1 from public.categories limit 1);
