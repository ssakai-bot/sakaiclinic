-- 発注・入荷・在庫の出入り・設定など、残りの共有データ。staff.sql、master.sql のあとに流す。

create schema if not exists private;
grant usage on schema private to authenticated;

-- ログインしている人の役割（職員の表に無い・使えない人は null）
create function private.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = (select auth.uid()) and active
$$;
revoke all on function private.my_role() from public, anon;
grant execute on function private.my_role() to authenticated;

-- 発注にできる人か：在庫担当・管理者と、代理に指定した現場看護師
create function private.can_order() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff
    where user_id = (select auth.uid()) and active and (role in ('buyer', 'admin') or can_order)
  )
$$;
revoke all on function private.can_order() from public, anon;
grant execute on function private.can_order() to authenticated;

create table public.lots (
  id text primary key,
  product_id text not null references public.products (id),
  exp date
);

create table public.orders (
  id text primary key,
  product_id text not null references public.products (id),
  wholesaler_id text not null references public.wholesalers (id),
  qty numeric not null check (qty > 0),
  rec numeric not null default 0,
  status text not null default '発注済み' check (status in ('発注済み', '一部納品', '納品済み', '取り消し')),
  ordered_by uuid not null,
  ordered_at timestamptz not null,
  note text not null default '',
  done_at timestamptz,
  cancelled_by uuid,
  cancelled_at timestamptz,
  -- カゴに入れた人と時刻（カゴを通さない発注は空。ordered_by は発注ボタンを押した人）
  requested_by uuid,
  requested_at timestamptz
);

-- 発注のカゴ。物品ごとに1行。午前・午後に、在庫担当か管理者が発注にする（発注にすると行は消える）
create table public.cart_items (
  product_id text primary key references public.products (id),
  wholesaler_id text not null references public.wholesalers (id),
  qty numeric not null check (qty > 0),
  note text not null default '',
  added_by uuid not null,
  added_at timestamptz not null
);

-- 出入りは足すだけ。直す・消すはできない
create table public.moves (
  id text primary key,
  at timestamptz not null,
  user_id uuid not null,
  note text not null default '',
  order_id text references public.orders (id),
  cancels_id text unique references public.moves (id), -- 同じ記録は一度しか取り消せない
  product_id text not null references public.products (id),
  lot_id text not null references public.lots (id),
  type text not null check (type in ('使用', '入荷', '棚卸し調整', '取り消し')),
  qty numeric not null,
  group_id text not null,
  check ((type = '取り消し') = (cancels_id is not null))
);

create table public.settings (key text primary key, value jsonb);
create table public.export_marks (target text primary key, at timestamptz not null);
create table public.quote_logs (
  id bigint generated always as identity primary key,
  name text not null,
  at timestamptz not null,
  by_user uuid not null,
  items int not null,
  wh_changed int not null
);
create table public.note_codes (code text primary key, product_id text not null references public.products (id));
create table public.purchases (
  id bigint generated always as identity primary key,
  bought_on date not null,
  code text not null,
  name text not null default '',
  qty numeric not null,
  wholesaler text not null
);

create index on public.lots (product_id);
create index on public.orders (product_id);
create index on public.orders (wholesaler_id);
create index on public.cart_items (wholesaler_id);
create index on public.moves (product_id);
create index on public.moves (lot_id);
create index on public.moves (order_id);
create index on public.note_codes (product_id);

-- 取り消しは、自分の記録（管理者はだれのでも）を、同じ数だけ戻すものに限る
create function private.check_cancel() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t public.moves;
begin
  select * into t from public.moves where id = new.cancels_id;
  if t.type = '取り消し' or t.qty <> -new.qty or t.lot_id <> new.lot_id or t.product_id <> new.product_id
     or t.order_id is distinct from new.order_id then
    raise exception '取り消しの内容が元の記録と合いません';
  end if;
  if t.user_id <> new.user_id and coalesce(private.my_role(), 'admin') <> 'admin' then
    raise exception 'ほかの人の記録は取り消せません';
  end if;
  return new;
end $$;
create trigger moves_check_cancel before insert on public.moves
  for each row when (new.cancels_id is not null) execute function private.check_cancel();

-- 届いた数と状態は、入荷（とその取り消し）の記録からデータベースが直す（2台で同時に納品しても数がずれない）
create function private.apply_receive() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders o set
    rec = o.rec + new.qty,
    status = case when o.status = '取り消し' then o.status
                  when o.rec + new.qty >= o.qty then '納品済み'
                  when o.rec + new.qty > 0 then '一部納品'
                  else '発注済み' end,
    done_at = case when o.status <> '取り消し' and o.rec + new.qty >= o.qty then new.at end
  where o.id = new.order_id;
  return new;
end $$;
create trigger moves_apply_receive after insert on public.moves
  for each row when (new.order_id is not null) execute function private.apply_receive();

alter table public.lots enable row level security;
alter table public.orders enable row level security;
alter table public.cart_items enable row level security;
alter table public.moves enable row level security;
alter table public.settings enable row level security;
alter table public.export_marks enable row level security;
alter table public.quote_logs enable row level security;
alter table public.note_codes enable row level security;
alter table public.purchases enable row level security;

revoke all on public.cart_items from anon, authenticated;
revoke all on public.lots, public.orders, public.moves, public.settings, public.export_marks,
  public.quote_logs, public.note_codes, public.purchases from anon, authenticated;
grant select, insert on public.lots, public.orders, public.moves, public.quote_logs, public.purchases to authenticated;
grant update (status, cancelled_by, cancelled_at) on public.orders to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select, insert, update on public.settings, public.export_marks, public.note_codes to authenticated;

create policy "staff read" on public.lots for select to authenticated using (private.my_role() is not null);
create policy "staff insert" on public.lots for insert to authenticated with check (private.my_role() is not null);

create policy "staff read" on public.orders for select to authenticated using (private.my_role() is not null);
-- 発注にするのは在庫担当と管理者だけ（現場看護師はカゴに入れる）
create policy "staff order" on public.orders for insert to authenticated
  with check (private.can_order() and ordered_by = (select auth.uid()) and status = '発注済み' and rec = 0);

-- カゴ：職員みんなが見て、入れて、数を直せる。外せるのは在庫担当・管理者（現場看護師は自分が入れた物だけ）
create policy "staff read" on public.cart_items for select to authenticated using (private.my_role() is not null);
create policy "staff add" on public.cart_items for insert to authenticated
  with check (private.my_role() is not null and added_by = (select auth.uid()));
create policy "staff edit" on public.cart_items for update to authenticated
  using (private.my_role() is not null) with check (private.my_role() is not null);
create policy "staff remove" on public.cart_items for delete to authenticated
  using (private.can_order() or (private.my_role() = 'staff' and added_by = (select auth.uid())));
create policy "cancel order" on public.orders for update to authenticated
  using (private.my_role() in ('buyer', 'admin') or (private.my_role() = 'staff' and ordered_by = (select auth.uid())))
  with check (status = '取り消し' and cancelled_by = (select auth.uid()));

-- 現場看護師は「使った」「取り消し」と、期限間近の「なくなった」だけ。入荷・棚卸しは在庫担当と管理者
create policy "staff read" on public.moves for select to authenticated using (private.my_role() is not null);
create policy "record moves" on public.moves for insert to authenticated
  with check (user_id = (select auth.uid()) and (
    private.my_role() in ('buyer', 'admin')
    or (private.my_role() = 'staff' and (type in ('使用', '取り消し') or (type = '棚卸し調整' and note = '使い切り（期限）')))
  ));

create policy "staff read" on public.settings for select to authenticated using (private.my_role() is not null);
create policy "write settings" on public.settings for insert to authenticated
  with check (private.my_role() = 'admin' or (private.my_role() = 'buyer' and key = 'appUrl'));
create policy "update settings" on public.settings for update to authenticated
  using (private.my_role() = 'admin' or (private.my_role() = 'buyer' and key = 'appUrl'))
  with check (private.my_role() = 'admin' or (private.my_role() = 'buyer' and key = 'appUrl'));

create policy "admin all" on public.export_marks for all to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');
create policy "admin all" on public.quote_logs for all to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');
create policy "stock all" on public.note_codes for all to authenticated
  using (private.my_role() in ('buyer', 'admin')) with check (private.my_role() in ('buyer', 'admin'));
create policy "stock read" on public.purchases for select to authenticated using (private.my_role() in ('buyer', 'admin'));
create policy "admin insert" on public.purchases for insert to authenticated with check (private.my_role() = 'admin');

-- 使う人：履歴に名前を出すので職員どうしは読める。名前・権限・使えるは管理者が直せる
create policy "staff read all" on public.staff for select to authenticated using (private.my_role() is not null);
grant update (name, role, active, can_order) on public.staff to authenticated;
create policy "admin update" on public.staff for update to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');
-- 自分の権限と「使える」は自分で変えられない（管理者がいなくならないように）
create function private.keep_own_access() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.user_id = auth.uid() and (new.role <> old.role or new.active <> old.active) then
    raise exception '自分の権限は変えられません';
  end if;
  return new;
end $$;
create trigger staff_keep_own_access before update on public.staff
  for each row execute function private.keep_own_access();

-- アプリの1回の操作ぶんを、まとめて書き込む（途中で失敗したら全部やめる）。権限は呼んだ人のまま
create function public.apply_changes(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare n int;
begin
  insert into public.categories (id, name, hue, sort)
    select id, name, hue, sort from jsonb_populate_recordset(null::public.categories, coalesce(p -> 'categories_new', '[]'));
  insert into public.categories (id, name, hue, sort)
    select id, name, hue, sort from jsonb_populate_recordset(null::public.categories, coalesce(p -> 'categories_upd', '[]'))
    on conflict (id) do update set name = excluded.name, hue = excluded.hue, sort = excluded.sort;

  insert into public.wholesalers (id, name, contact, active)
    select id, name, contact, active from jsonb_populate_recordset(null::public.wholesalers, coalesce(p -> 'wholesalers_new', '[]'));
  insert into public.wholesalers (id, name, contact, active)
    select id, name, contact, active from jsonb_populate_recordset(null::public.wholesalers, coalesce(p -> 'wholesalers_upd', '[]'))
    on conflict (id) do update set name = excluded.name, contact = excluded.contact, active = excluded.active;

  insert into public.products (id, jan, name, spec, maker, category_id, wholesaler_id, unit, par, oqd, track, active, note, img, added_at)
    select id, jan, name, spec, maker, category_id, wholesaler_id, unit, par, oqd, track, active, note, img, added_at
    from jsonb_populate_recordset(null::public.products, coalesce(p -> 'products_new', '[]'));
  insert into public.products (id, jan, name, spec, maker, category_id, wholesaler_id, unit, par, oqd, track, active, note, img, added_at)
    select id, jan, name, spec, maker, category_id, wholesaler_id, unit, par, oqd, track, active, note, img, added_at
    from jsonb_populate_recordset(null::public.products, coalesce(p -> 'products_upd', '[]'))
    on conflict (id) do update set jan = excluded.jan, name = excluded.name, spec = excluded.spec, maker = excluded.maker,
      category_id = excluded.category_id, wholesaler_id = excluded.wholesaler_id, unit = excluded.unit, par = excluded.par,
      oqd = excluded.oqd, track = excluded.track, active = excluded.active, note = excluded.note, img = excluded.img,
      added_at = excluded.added_at;

  insert into public.product_quotes (product_id, wholesaler_id, price)
    select product_id, wholesaler_id, price from jsonb_populate_recordset(null::public.product_quotes, coalesce(p -> 'quotes_set', '[]'))
    on conflict (product_id, wholesaler_id) do update set price = excluded.price;
  delete from public.product_quotes q
    using jsonb_populate_recordset(null::public.product_quotes, coalesce(p -> 'quotes_delete', '[]')) d
    where q.product_id = d.product_id and q.wholesaler_id = d.wholesaler_id;

  insert into public.favorites (product_id)
    select jsonb_array_elements_text(coalesce(p -> 'favorites_add', '[]')) on conflict do nothing;
  delete from public.favorites
    where user_id = (select auth.uid())
      and product_id in (select jsonb_array_elements_text(coalesce(p -> 'favorites_delete', '[]')));

  insert into public.lots (id, product_id, exp)
    select id, product_id, exp from jsonb_populate_recordset(null::public.lots, coalesce(p -> 'lots_new', '[]'));
  insert into public.orders (id, product_id, wholesaler_id, qty, ordered_by, ordered_at, note, requested_by, requested_at)
    select id, product_id, wholesaler_id, qty, ordered_by, ordered_at, note, requested_by, requested_at
    from jsonb_populate_recordset(null::public.orders, coalesce(p -> 'orders_new', '[]'));

  -- カゴ：入れる（同じ物が先に入っていれば数を足す）・直す・外す。外せなかったら、発注も含めて全部やめる
  -- （2人が同時に同じカゴを発注にしても、二重にならない）
  insert into public.cart_items (product_id, wholesaler_id, qty, note, added_by, added_at)
    select product_id, wholesaler_id, qty, note, added_by, added_at
    from jsonb_populate_recordset(null::public.cart_items, coalesce(p -> 'cart_new', '[]'))
    on conflict (product_id) do update set
      qty = public.cart_items.qty + excluded.qty,
      wholesaler_id = excluded.wholesaler_id,
      note = case when excluded.note <> '' then excluded.note else public.cart_items.note end,
      added_by = excluded.added_by, added_at = excluded.added_at;
  update public.cart_items c set wholesaler_id = d.wholesaler_id, qty = d.qty, note = d.note, added_by = d.added_by, added_at = d.added_at
    from jsonb_populate_recordset(null::public.cart_items, coalesce(p -> 'cart_upd', '[]')) d where c.product_id = d.product_id;
  get diagnostics n = row_count;
  if n <> jsonb_array_length(coalesce(p -> 'cart_upd', '[]')) then raise exception 'カゴを直せません'; end if;
  delete from public.cart_items
    where product_id in (select jsonb_array_elements_text(coalesce(p -> 'cart_delete', '[]')));
  get diagnostics n = row_count;
  if n <> jsonb_array_length(coalesce(p -> 'cart_delete', '[]')) then raise exception 'カゴがもう変わっています'; end if;
  update public.orders o set status = '取り消し', cancelled_by = (select auth.uid()), cancelled_at = d.cancelled_at
    from jsonb_populate_recordset(null::public.orders, coalesce(p -> 'orders_cancel', '[]')) d where o.id = d.id;
  get diagnostics n = row_count;
  if n <> jsonb_array_length(coalesce(p -> 'orders_cancel', '[]')) then raise exception '発注を取り消せません'; end if;
  insert into public.moves (id, at, user_id, note, order_id, cancels_id, product_id, lot_id, type, qty, group_id)
    select id, at, user_id, note, order_id, cancels_id, product_id, lot_id, type, qty, group_id
    from jsonb_populate_recordset(null::public.moves, coalesce(p -> 'moves_new', '[]'));

  insert into public.settings (key, value)
    select d ->> 'key', d -> 'value' from jsonb_array_elements(coalesce(p -> 'settings', '[]')) d
    on conflict (key) do update set value = excluded.value;
  insert into public.export_marks (target, at)
    select target, at from jsonb_populate_recordset(null::public.export_marks, coalesce(p -> 'export_marks', '[]'))
    on conflict (target) do update set at = excluded.at;
  insert into public.quote_logs (name, at, by_user, items, wh_changed)
    select name, at, by_user, items, wh_changed from jsonb_populate_recordset(null::public.quote_logs, coalesce(p -> 'quote_logs_new', '[]'));
  insert into public.note_codes (code, product_id)
    select code, product_id from jsonb_populate_recordset(null::public.note_codes, coalesce(p -> 'note_codes', '[]'))
    on conflict (code) do update set product_id = excluded.product_id;
  update public.staff s set name = d.name, role = d.role, active = d.active, can_order = coalesce(d.can_order, s.can_order)
    from jsonb_populate_recordset(null::public.staff, coalesce(p -> 'staff_upd', '[]')) d where s.user_id = d.user_id;
  get diagnostics n = row_count;
  if n <> jsonb_array_length(coalesce(p -> 'staff_upd', '[]')) then raise exception '使う人を直せません'; end if;
end $$;
revoke all on function public.apply_changes(jsonb) from public, anon;
grant execute on function public.apply_changes(jsonb) to authenticated;

-- 購入履歴は空のときに一度だけ入れる（2台が同時に開いても二重にならない）
create function public.import_purchases(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('import_purchases'));
  if exists (select 1 from public.purchases) then return; end if;
  insert into public.purchases (bought_on, code, name, qty, wholesaler)
    select bought_on, code, name, qty, wholesaler from jsonb_populate_recordset(null::public.purchases, p);
end $$;
revoke all on function public.import_purchases(jsonb) from public, anon;
grant execute on function public.import_purchases(jsonb) to authenticated;

-- ほかの端末の変更をすぐ出す（Realtime）
alter publication supabase_realtime add table
  public.categories, public.wholesalers, public.products, public.product_quotes, public.lots, public.orders,
  public.cart_items, public.moves, public.settings, public.export_marks, public.quote_logs, public.note_codes, public.staff;
