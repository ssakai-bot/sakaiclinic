// ログインしているときのデータ（物品・発注・入荷・設定など全部）を Supabase で読み書きする。
// 表の形は supabase/master.sql と supabase/shared.sql。アプリの中の形（AppState）はそのままで、ここで表の列との読み替えをする
import type { RealtimeChannel } from "@supabase/supabase-js"

import purchaseHistory from "@/lib/demo/purchase-history.json"
import type { AppState, CartItem, Move, Order, Product, PurchaseHistory, Role } from "@/lib/domain/types"

import { getSupabase } from "./client"

type Row = Record<string, unknown>

/** 一度に返る行数には上限があるので、分けて全部読む */
async function selectAll(table: string, order: string[]): Promise<Row[]> {
  const size = 1000
  const rows: Row[] = []
  for (let from = 0; ; from += size) {
    let query = getSupabase().from(table).select("*")
    for (const column of order) query = query.order(column)
    const { data, error } = await query.range(from, from + size - 1)
    if (error) throw error
    rows.push(...(data as Row[]))
    if (data.length < size) return rows
  }
}

const iso = (t: unknown) => new Date(t as string).toISOString()

/** 全部読む。役割で読めない物（現場看護師の仕入単価など）は空で返る */
export async function loadShared(): Promise<AppState> {
  const [cats, whs, prods, quotes, favs, lots, orders, cart, moves, settings, marks, logs, codes, purchases, staff] =
    await Promise.all([
      selectAll("categories", ["sort", "id"]),
      selectAll("wholesalers", ["id"]),
      selectAll("products", ["id"]),
      selectAll("product_quotes", ["product_id", "wholesaler_id"]),
      selectAll("favorites", ["product_id", "user_id"]),
      selectAll("lots", ["id"]),
      selectAll("orders", ["ordered_at", "id"]),
      selectAll("cart_items", ["added_at", "product_id"]),
      selectAll("moves", ["at", "id"]),
      selectAll("settings", ["key"]),
      selectAll("export_marks", ["target"]),
      selectAll("quote_logs", ["id"]),
      selectAll("note_codes", ["code"]),
      selectAll("purchases", ["bought_on", "id"]),
      selectAll("staff", ["created_at", "user_id"]),
    ])

  const quoteOf = new Map<string, Record<string, number>>()
  for (const q of quotes) {
    const pid = q.product_id as string
    quoteOf.set(pid, { ...quoteOf.get(pid), [q.wholesaler_id as string]: q.price as number })
  }
  const favorite = new Set(favs.map((f) => f.product_id as string))
  const setting = new Map(settings.map((s) => [s.key as string, s.value]))

  return {
    settings: {
      expiryDays: (setting.get("expiryDays") as number | null) ?? 30,
      appUrl: (setting.get("appUrl") as string | null) ?? undefined,
      simple: (setting.get("simple") as boolean | null) ?? undefined,
    },
    users: staff.map((s) => ({
      id: s.user_id as string,
      name: s.name as string,
      role: s.role as Role,
      active: s.active as boolean,
      canOrder: s.can_order === true,
    })),
    categories: cats as unknown as AppState["categories"],
    wholesalers: whs as unknown as AppState["wholesalers"],
    products: prods.map(
      (r): Product => ({
        id: r.id as string,
        jan: r.jan as string,
        name: r.name as string,
        spec: r.spec as string,
        maker: r.maker as string,
        cat: r.category_id as string,
        wh: r.wholesaler_id as string,
        unit: r.unit as string,
        quote: quoteOf.get(r.id as string) ?? {},
        par: r.par as number | null,
        oqd: r.oqd as number | null,
        track: r.track as boolean,
        active: r.active as boolean,
        note: r.note as string,
        img: r.img as string,
        fav: favorite.has(r.id as string),
        ...(r.added_at ? { addedAt: iso(r.added_at) } : {}),
      })
    ),
    lots: lots.map((r) => ({ id: r.id as string, pid: r.product_id as string, exp: r.exp as string | null })),
    orders: orders.map((r): Order => {
      const by = r.ordered_by as string
      const at = iso(r.ordered_at)
      return {
        id: r.id as string,
        pid: r.product_id as string,
        wid: r.wholesaler_id as string,
        qty: r.qty as number,
        status: r.status as Order["status"],
        rec: r.rec as number,
        // カゴを通した発注は、カゴに入れた人と時刻。通さない発注（これまでの分）は発注した人と同じ
        reqBy: (r.requested_by as string | null) ?? by,
        reqAt: r.requested_at ? iso(r.requested_at) : at,
        ordBy: by,
        ordAt: at,
        note: r.note as string,
        doneAt: r.done_at ? iso(r.done_at) : null,
        ...(r.cancelled_at ? { canBy: r.cancelled_by as string, canAt: iso(r.cancelled_at) } : {}),
      }
    }),
    cart: cart.map(
      (r): CartItem => ({
        pid: r.product_id as string,
        wid: r.wholesaler_id as string,
        qty: r.qty as number,
        note: r.note as string,
        by: r.added_by as string,
        at: iso(r.added_at),
      })
    ),
    moves: moves.map(
      (r): Move => ({
        id: r.id as string,
        at: iso(r.at),
        user: r.user_id as string,
        note: r.note as string,
        orderId: r.order_id as string | null,
        cancelsId: r.cancels_id as string | null,
        pid: r.product_id as string,
        lotId: r.lot_id as string,
        type: r.type as Move["type"],
        qty: r.qty as number,
        g: r.group_id as string,
      })
    ),
    lastExport: Object.fromEntries(marks.map((m) => [m.target as string, iso(m.at)])),
    quoteName: (setting.get("quoteName") as string | null) ?? undefined,
    quoteLog: logs.map((l) => ({
      name: l.name as string,
      at: iso(l.at),
      by: l.by_user as string,
      items: l.items as number,
      whChanged: l.wh_changed as number,
    })),
    noteCodes: Object.fromEntries(codes.map((c) => [c.code as string, c.product_id as string])),
    purchases: purchases.length
      ? {
          quoteName: (purchaseHistory as unknown as PurchaseHistory).quoteName,
          names: Object.fromEntries(purchases.filter((r) => r.name).map((r) => [r.code as string, r.name as string])),
          rows: purchases.map((r) => [r.bought_on as string, r.code as string, r.qty as number, r.wholesaler as string]),
        }
      : undefined,
  }
}

/** 前の内容と比べて、足した物と直した物に分け、表の行にする */
function changes<T>(prev: T[], next: T[], id: (x: T) => string, row: (x: T) => Row) {
  const before = new Map(prev.map((x) => [id(x), x]))
  const added: Row[] = []
  const updated: Row[] = []
  for (const x of next) {
    const old = before.get(id(x))
    if (!old) added.push(row(x))
    else if (old !== x && JSON.stringify(row(old)) !== JSON.stringify(row(x))) updated.push(row(x))
  }
  return { added, updated }
}

const productRow = (p: Product): Row => ({
  id: p.id,
  jan: p.jan,
  name: p.name,
  spec: p.spec,
  maker: p.maker,
  category_id: p.cat,
  wholesaler_id: p.wh,
  unit: p.unit,
  par: p.par,
  oqd: p.oqd,
  track: p.track,
  active: p.active,
  note: p.note,
  img: p.img,
  added_at: p.addedAt ?? null,
})

const orderRow = (o: Order): Row => ({
  id: o.id,
  product_id: o.pid,
  wholesaler_id: o.wid,
  qty: o.qty,
  ordered_by: o.ordBy,
  ordered_at: o.ordAt,
  note: o.note,
  requested_by: o.reqBy,
  requested_at: o.reqAt,
})

const cartRow = (c: CartItem): Row => ({
  product_id: c.pid,
  wholesaler_id: c.wid,
  qty: c.qty,
  note: c.note,
  added_by: c.by,
  added_at: c.at,
})

const moveRow = (m: Move): Row => ({
  id: m.id,
  at: m.at,
  user_id: m.user,
  note: m.note,
  order_id: m.orderId,
  cancels_id: m.cancelsId,
  product_id: m.pid,
  lot_id: m.lotId,
  type: m.type,
  qty: m.qty,
  group_id: m.g,
})

/** prev（Supabase にある内容）から next で変わったぶん。変わっていなければ null */
export function diffShared(prev: AppState, next: AppState): Record<string, Row[] | string[]> | null {
  const categories = changes(prev.categories, next.categories, (c) => c.id, (c) => ({ ...c }))
  const wholesalers = changes(prev.wholesalers, next.wholesalers, (w) => w.id, (w) => ({ ...w }))
  const products = changes(prev.products, next.products, (p) => p.id, productRow)

  const quotesSet: Row[] = []
  const quotesDelete: Row[] = []
  const favoritesAdd: string[] = []
  const favoritesDelete: string[] = []
  const before = new Map(prev.products.map((p) => [p.id, p]))
  for (const p of next.products) {
    const old = before.get(p.id)
    if (old === p) continue
    for (const [wid, price] of Object.entries(p.quote)) {
      if (old?.quote[wid] !== price) quotesSet.push({ product_id: p.id, wholesaler_id: wid, price })
    }
    for (const wid of Object.keys(old?.quote ?? {})) {
      if (p.quote[wid] == null) quotesDelete.push({ product_id: p.id, wholesaler_id: wid })
    }
    if (p.fav && !old?.fav) favoritesAdd.push(p.id)
    if (!p.fav && old?.fav) favoritesDelete.push(p.id)
  }

  const oldLots = new Set(prev.lots.map((l) => l.id))
  const oldMoves = new Set(prev.moves.map((m) => m.id))
  const oldOrders = new Map(prev.orders.map((o) => [o.id, o]))
  // 届いた数と状態はデータベースが入荷の記録から直すので、送るのは新しい発注と取り消しだけ
  const ordersNew = next.orders.filter((o) => !oldOrders.has(o.id))
  const ordersCancel = next.orders.filter(
    (o) => o.status === "取り消し" && oldOrders.has(o.id) && oldOrders.get(o.id)?.status !== "取り消し"
  )

  // カゴ：足した物・数などを直した物・外した物（発注にしたときも外れる）
  const cart = changes(prev.cart ?? [], next.cart ?? [], (c) => c.pid, cartRow)
  const nextCart = new Set((next.cart ?? []).map((c) => c.pid))
  const cartDelete = (prev.cart ?? []).filter((c) => !nextCart.has(c.pid)).map((c) => c.pid)

  const values = (s: AppState): Record<string, unknown> => ({
    expiryDays: s.settings.expiryDays,
    appUrl: s.settings.appUrl ?? null,
    simple: s.settings.simple ?? null,
    quoteName: s.quoteName ?? null,
  })
  const oldValues = values(prev)
  const settings = Object.entries(values(next))
    .filter(([key, value]) => oldValues[key] !== value)
    .map(([key, value]) => ({ key, value }))

  const staff = changes(prev.users, next.users, (u) => u.id, (u) => ({
    user_id: u.id,
    name: u.name,
    role: u.role,
    active: u.active,
    can_order: u.canOrder === true,
  }))

  const all: Record<string, Row[] | string[]> = {
    categories_new: categories.added,
    categories_upd: categories.updated,
    wholesalers_new: wholesalers.added,
    wholesalers_upd: wholesalers.updated,
    products_new: products.added,
    products_upd: products.updated,
    quotes_set: quotesSet,
    quotes_delete: quotesDelete,
    favorites_add: favoritesAdd,
    favorites_delete: favoritesDelete,
    lots_new: next.lots.filter((l) => !oldLots.has(l.id)).map((l) => ({ id: l.id, product_id: l.pid, exp: l.exp })),
    orders_new: ordersNew.map(orderRow),
    cart_new: cart.added,
    cart_upd: cart.updated,
    cart_delete: cartDelete,
    orders_cancel: ordersCancel.map((o) => ({ id: o.id, cancelled_at: o.canAt })),
    moves_new: next.moves.filter((m) => !oldMoves.has(m.id)).map(moveRow),
    settings,
    export_marks: Object.entries(next.lastExport ?? {})
      .filter(([target, at]) => prev.lastExport?.[target] !== at)
      .map(([target, at]) => ({ target, at })),
    quote_logs_new: (next.quoteLog ?? [])
      .slice((prev.quoteLog ?? []).length)
      .map((l) => ({ name: l.name, at: l.at, by_user: l.by, items: l.items, wh_changed: l.whChanged })),
    note_codes: Object.entries(next.noteCodes ?? {})
      .filter(([code, pid]) => prev.noteCodes?.[code] !== pid)
      .map(([code, pid]) => ({ code, product_id: pid })),
    // 使う人はアプリから足せない（ログインのアカウントが要る）ので、直した物だけ
    staff_upd: staff.updated,
  }
  const used = Object.entries(all).filter(([, rows]) => rows.length)
  return used.length ? Object.fromEntries(used) : null
}

/** 1回の操作ぶんをまとめて書き込む（途中で失敗したら全部やめる） */
export async function applyChanges(p: Record<string, unknown>): Promise<void> {
  const { error } = await getSupabase().rpc("apply_changes", { p })
  if (error) throw error
}

/** 台帳が空の Supabase に、分類・卸業者・物品・仕入単価を入れる（管理者が一度だけ） */
export async function importMaster(s: AppState): Promise<void> {
  const empty: AppState = { ...s, categories: [], wholesalers: [], products: [] }
  const p = diffShared(empty, s)
  if (p) await applyChanges(p)
}

/** 購入の記録が空なら、アプリに入っている購入履歴を入れる（管理者が開いたとき） */
export async function importPurchases(): Promise<void> {
  const h = purchaseHistory as unknown as PurchaseHistory
  const { error } = await getSupabase().rpc("import_purchases", {
    p: h.rows.map(([bought_on, code, qty, wholesaler]) => ({
      bought_on,
      code,
      name: h.names[code] ?? "",
      qty,
      wholesaler,
    })),
  })
  if (error) throw error
}

/** ほかの端末で変わったら onChange を呼ぶ。戻り値で止める */
export function watchShared(onChange: () => void): () => void {
  const supabase = getSupabase()
  const channel: RealtimeChannel = supabase
    .channel("shared-data")
    .on("postgres_changes", { event: "*", schema: "public" }, onChange)
    .subscribe()
  // 通信が切れていたあいだの分は、画面に戻ったときに読み直す
  const onVisible = () => {
    if (document.visibilityState === "visible") onChange()
  }
  document.addEventListener("visibilitychange", onVisible)
  return () => {
    document.removeEventListener("visibilitychange", onVisible)
    void supabase.removeChannel(channel)
  }
}
