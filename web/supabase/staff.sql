-- 職員の表。ここに載っている人だけがアプリを使える。
-- Supabase の管理画面 > SQL Editor に全部貼り付けて、Run を1回押す。
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role text not null check (role in ('staff', 'buyer', 'admin')), -- 現場看護師・在庫担当・管理者
  active boolean not null default true,
  can_order boolean not null default false, -- 現場看護師が代理で発注できる
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;

-- ログインした本人の行だけ読める。アプリからの追加・変更・削除はできない
revoke all on public.staff from anon, authenticated;
grant select on public.staff to authenticated;
create policy "read own staff row" on public.staff
  for select to authenticated
  using ((select auth.uid()) = user_id);
