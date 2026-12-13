-- 消耗品の台帳（分類・卸業者・物品・仕入単価）と、お気に入りの表。staff.sql のあとに流す。
-- 読めるのは職員の表（staff）に載っている人だけ。台帳を足す・直すのは管理者だけ。

create table public.categories (
  id text primary key,
  name text not null,
  hue int not null default 0,
  sort int not null default 0
);

create table public.wholesalers (
  id text primary key,
  name text not null,
  contact text not null default '',
  active boolean not null default true
);

create table public.products (
  id text primary key,
  jan text not null default '',
  name text not null,
  spec text not null default '',
  maker text not null default '',
  category_id text not null references public.categories (id),
  wholesaler_id text not null references public.wholesalers (id),
  unit text not null default '個',
  par numeric,
  oqd int,
  track boolean not null default false,
  active boolean not null default true,
  note text not null default '',
  img text not null default '',
  added_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 仕入単価は現場看護師に見せないので、物品とは別の表にする
create table public.product_quotes (
  product_id text not null references public.products (id) on delete cascade,
  wholesaler_id text not null references public.wholesalers (id),
  price numeric not null,
  primary key (product_id, wholesaler_id)
);

-- お気に入りは人ごと
create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  primary key (user_id, product_id)
);

create index on public.products (category_id);
create index on public.products (wholesaler_id);
create index on public.product_quotes (wholesaler_id);
create index on public.favorites (product_id);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

alter table public.categories enable row level security;
alter table public.wholesalers enable row level security;
alter table public.products enable row level security;
alter table public.product_quotes enable row level security;
alter table public.favorites enable row level security;

revoke all on public.categories, public.wholesalers, public.products, public.product_quotes, public.favorites
  from anon, authenticated;
grant select, insert, update on public.categories, public.wholesalers, public.products to authenticated;
grant select, insert, update, delete on public.product_quotes to authenticated;
grant select, insert, delete on public.favorites to authenticated;

-- 分類・卸業者・物品：職員は読める。管理者だけ足す・直す（削除はしない。使わない物は active を外す）
do $$
declare t text;
begin
  foreach t in array array['categories', 'wholesalers', 'products'] loop
    execute format($f$create policy "staff read" on public.%I for select to authenticated
      using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active))$f$, t);
    execute format($f$create policy "admin insert" on public.%I for insert to authenticated
      with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'))$f$, t);
    execute format($f$create policy "admin update" on public.%I for update to authenticated
      using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'))
      with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'))$f$, t);
  end loop;
end $$;

-- 仕入単価：在庫担当と管理者が読める。管理者だけ書ける
create policy "buyer read" on public.product_quotes for select to authenticated
  using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role in ('buyer', 'admin')));
create policy "admin insert" on public.product_quotes for insert to authenticated
  with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'));
create policy "admin update" on public.product_quotes for update to authenticated
  using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'))
  with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'));
create policy "admin delete" on public.product_quotes for delete to authenticated
  using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'));

-- お気に入り：自分の分だけ
create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = (select auth.uid())
    and exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active))
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active));
