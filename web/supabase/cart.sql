-- 発注のカゴを、いまある Supabase に足す（一度だけ流す）。新しく作るときは shared.sql に同じ内容が入っている。
-- ・orders に「カゴに入れた人・時刻」の列を足す
-- ・cart_items（カゴ）の表と権限を作る
-- ・発注にできるのは在庫担当と管理者だけにする（現場看護師はカゴに入れる）
-- ・apply_changes をカゴに対応させる

alter table public.orders add column requested_by uuid, add column requested_at timestamptz;

create table public.cart_items (
  product_id text primary key references public.products (id),
  wholesaler_id text not null references public.wholesalers (id),
  qty numeric not null check (qty > 0),
  note text not null default '',
  added_by uuid not null,
  added_at timestamptz not null
);
create index on public.cart_items (wholesaler_id);
alter table public.cart_items enable row level security;
revoke all on public.cart_items from anon, authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;

drop policy "staff order" on public.orders;
create policy "staff order" on public.orders for insert to authenticated
  with check (private.my_role() in ('buyer', 'admin') and ordered_by = (select auth.uid()) and status = '発注済み' and rec = 0);

create policy "staff read" on public.cart_items for select to authenticated using (private.my_role() is not null);
create policy "staff add" on public.cart_items for insert to authenticated
  with check (private.my_role() is not null and added_by = (select auth.uid()));
create policy "staff edit" on public.cart_items for update to authenticated
  using (private.my_role() is not null) with check (private.my_role() is not null);
create policy "staff remove" on public.cart_items for delete to authenticated
  using (private.my_role() in ('buyer', 'admin') or (private.my_role() = 'staff' and added_by = (select auth.uid())));

alter publication supabase_realtime add table public.cart_items;

create or replace function public.apply_changes(p jsonb) returns void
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
  update public.staff s set name = d.name, role = d.role, active = d.active
    from jsonb_populate_recordset(null::public.staff, coalesce(p -> 'staff_upd', '[]')) d where s.user_id = d.user_id;
  get diagnostics n = row_count;
  if n <> jsonb_array_length(coalesce(p -> 'staff_upd', '[]')) then raise exception '使う人を直せません'; end if;
end $$;
revoke all on function public.apply_changes(jsonb) from public, anon;
grant execute on function public.apply_changes(jsonb) to authenticated;
