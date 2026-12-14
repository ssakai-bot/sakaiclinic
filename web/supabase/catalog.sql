-- 発注先リスト（JANコードから品名・メーカー・卸業者・単価を引く表）。master.sql のあとに流す。
-- 物品を追加するときにだけ使うので、読むのも書くのも管理者だけ。単価が入るので、公開するファイルには置かない。
-- 中身は、アプリの「管理 > 物品 > 発注先リストを取り込む」で、Excel から入れる

create table public.catalog (
  jan text primary key,
  name text not null,
  spec text not null default '',
  maker text not null default '',
  wholesaler_id text references public.wholesalers (id),
  -- 卸業者ごとの単価。{"W-001": 1234, ...}
  quotes jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now()
);

create index on public.catalog (wholesaler_id);

alter table public.catalog enable row level security;
revoke all on public.catalog from anon, authenticated;
grant select, insert, update, delete on public.catalog to authenticated;

create policy "admin all" on public.catalog for all to authenticated
  using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'))
  with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin'));
