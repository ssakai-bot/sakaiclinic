// 物品の詳細・使用の登録などのシートに渡す形（ホームと同じく、画面は AppState を直接読まない）
import { byExpiry, defaultOrderQty } from "@/lib/domain/actions"
import { daysBetween, expiryLabel, monthDayJa, toYmd } from "@/lib/domain/dates"
import { isSimple } from "@/lib/domain/simple"
import { isOpen, stockState, STOCK_STATE_LABEL, totals, type StockStateKey } from "@/lib/domain/stock"
import type { AppState, MoveType, Role } from "@/lib/domain/types"

import { expiryBadge, wholesalerTone, type ProductTile, type Tone } from "./home"
import { personName, visibleNote } from "./user-name"
import { productImageSrc } from "./product-image"

export interface LotRow {
  lotId: string
  /** "2026/12/10"（期限を管理しない分は "期限なし"） */
  expiry: string
  /** 負なら期限切れ。期限なしは null */
  daysLeft: number | null
  /** 残り日数のバッジの色（expiryBadge） */
  badge: "low" | "warn" | "outline"
  qty: number
}

export interface OpenOrderRow {
  orderId: string
  orderedOn: string
  qty: number
  received: number
  wholesaler: string
  wholesalerTone: Tone
}

export interface HistoryRow {
  group: string
  /** 「使った」「入荷」「棚卸し」 */
  kind: string
  /** 増えたら正 */
  qty: number
  /** "12月3日 14:05" */
  at: string
  /** 記録した人。引き継ぎ（AppSheet）の記録は null */
  user: string | null
  cancelled: boolean
}

export interface ProductDetail {
  product: ProductTile
  /** お気に入りに入っているか */
  fav: boolean
  unit: string
  stock: number
  state: StockStateKey
  stateLabel: string
  category: string
  spec: string
  maker: string
  jan: string
  wholesaler: string
  wholesalerTone: Tone
  /** いつもの卸業者の見積単価（円）。現場看護師には出さないので null */
  price: number | null
  /** 単価を見せる人か（現場看護師は見ない） */
  showPrice: boolean
  par: number | null
  usualOrderQty: number | null
  /** 使用期限を管理する物品か */
  track: boolean
  lots: LotRow[]
  openOrders: OpenOrderRow[]
  /** 最近の出入り（新しい順に5件）。現場看護師には出さないので空 */
  history: HistoryRow[]
}

const KIND_LABEL: Record<Exclude<MoveType, "取り消し">, string> = {
  使用: "使った",
  入荷: "入荷",
  棚卸し調整: "棚卸し",
}

const timeFormat = new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" })

export function buildProductDetail(s: AppState, pid: string, now: Date, role: Role): ProductDetail | null {
  const p = s.products.find((x) => x.id === pid)
  if (!p) return null
  const today = toYmd(now)
  const { byLot, byProduct } = totals(s.moves)
  const stock = byProduct.get(pid) ?? 0
  const hasOpen = s.orders.some((o) => o.pid === pid && isOpen(o))
  const simple = isSimple(s.settings)
  const state = stockState(p, stock, hasOpen, simple)
  const whName = (id: string) => s.wholesalers.find((w) => w.id === id)?.name ?? "未設定"
  const isNurse = role === "staff"

  const lots: LotRow[] = s.lots
    .filter((l) => l.pid === pid && (byLot.get(l.id) ?? 0) !== 0)
    .sort(byExpiry)
    .map((l) => ({
      lotId: l.id,
      expiry: expiryLabel(l.exp),
      daysLeft: l.exp ? daysBetween(today, l.exp) : null,
      badge: l.exp ? expiryBadge(daysBetween(today, l.exp), s.settings.expiryDays) : "outline",
      qty: byLot.get(l.id) ?? 0,
    }))

  const openOrders: OpenOrderRow[] = s.orders
    .filter((o) => o.pid === pid && isOpen(o))
    .map((o) => ({
      orderId: o.id,
      orderedOn: monthDayJa(o.ordAt),
      qty: o.qty,
      received: o.rec,
      wholesaler: whName(o.wid),
      wholesalerTone: wholesalerTone(s, o.wid),
    }))

  // 出入りは一度の操作（g）ごとにまとめる。取り消しの記録そのものは出さず、取り消された操作に印を付ける
  const cancelled = new Set(s.moves.map((m) => m.cancelsId).filter((id): id is string => id != null))
  const groups = new Map<string, HistoryRow & { iso: string }>()
  if (!isNurse) {
    for (const m of s.moves) {
      if (m.pid !== pid || m.type === "取り消し") continue
      const g = groups.get(m.g)
      if (g) {
        g.qty += m.qty
        g.cancelled = g.cancelled && cancelled.has(m.id)
      } else {
        groups.set(m.g, {
          group: m.g,
          kind: KIND_LABEL[m.type],
          qty: m.qty,
          iso: m.at,
          at: `${monthDayJa(m.at)} ${timeFormat.format(new Date(m.at))}`,
          user: personName(s, m.user),
          cancelled: cancelled.has(m.id),
        })
      }
    }
  }
  const history = [...groups.values()]
    .sort((a, b) => b.iso.localeCompare(a.iso))
    .slice(0, 5)
    .map((g): HistoryRow => ({ group: g.group, kind: g.kind, qty: g.qty, at: g.at, user: g.user, cancelled: g.cancelled }))

  return {
    product: {
      id: p.id,
      name: p.name,
      img: productImageSrc(p.img),
      cat: p.cat,
      low: state === "low",
    },
    fav: !!p.fav,
    unit: p.unit,
    stock,
    state,
    // シンプル表示は定数を使わないので、発注中のほかは状態の名前を出さない（元のアプリと同じ）
    stateLabel: simple && state === "none" ? "" : STOCK_STATE_LABEL[state],
    category: s.categories.find((c) => c.id === p.cat)?.name ?? "未分類",
    spec: p.spec,
    maker: p.maker,
    jan: p.jan,
    wholesaler: whName(p.wh),
    wholesalerTone: wholesalerTone(s, p.wh),
    price: isNurse ? null : (p.quote[p.wh] ?? null),
    showPrice: !isNurse,
    par: p.par,
    usualOrderQty: p.oqd,
    track: p.track,
    lots,
    openOrders,
    history,
  }
}

/** 発注のシートで選ぶ卸業者 */
export interface OrderWholesaler {
  id: string
  name: string
  tone: Tone
  /** この卸業者の見積単価（円）。未登録は null */
  price: number | null
}

export interface OrderForm {
  product: ProductTile
  unit: string
  stock: number
  /** 最初に入れておく数（定数まで足りない分。シンプル表示はいつもの発注数） */
  defaultQty: number
  /** 最初に選んでおく卸業者（いつもの卸業者。使っていなければ先頭） */
  defaultWid: string
  wholesalers: OrderWholesaler[]
  /** まだ届いていない同じ物品の発注（二重発注の注意に使う） */
  pending: { orderId: string; orderedOn: string; by: string | null; qty: number; received: number }[]
  /** もうカゴに入っているとき（入れると数が増える）。最後に入れた人は引き継ぎの仮の人なら null */
  inCart: { qty: number; by: string | null } | null
}

export function buildOrderForm(s: AppState, pid: string): OrderForm | null {
  const p = s.products.find((x) => x.id === pid)
  if (!p) return null
  const { byProduct } = totals(s.moves)
  const stock = byProduct.get(pid) ?? 0
  const pending = s.orders.filter((o) => o.pid === pid && isOpen(o))
  const wholesalers = s.wholesalers
    .filter((w) => w.active)
    .map((w) => ({ id: w.id, name: w.name, tone: wholesalerTone(s, w.id), price: p.quote[w.id] ?? null }))
  return {
    product: { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low: false },
    unit: p.unit,
    stock,
    defaultQty: defaultOrderQty(p.par, p.oqd, stock, isSimple(s.settings)),
    defaultWid: wholesalers.some((w) => w.id === p.wh) ? p.wh : (wholesalers[0]?.id ?? p.wh),
    wholesalers,
    inCart: (() => {
      const c = s.cart?.find((x) => x.pid === pid)
      return c ? { qty: c.qty, by: personName(s, c.by) } : null
    })(),
    pending: pending.map((o) => ({
      orderId: o.id,
      orderedOn: monthDayJa(o.ordAt),
      by: personName(s, o.ordBy || o.reqBy),
      qty: o.qty,
      received: o.rec,
    })),
  }
}

/** 納品・入荷のシートの中身（元のアプリの shRecv） */
export interface ReceiveForm {
  product: ProductTile
  unit: string
  stock: number
  /** 使用期限を入れる物品か */
  track: boolean
  /** 最初に入れておく届いた数（発注からなら、まだ届いていない数。少なくとも1） */
  defaultQty: number
  /** 発注から届いたとき。発注によらない入荷（サンプルなど）は null */
  order: {
    id: string
    orderedOn: string
    /** 発注した人。引き継ぎ（AppSheet）の記録は null */
    by: string | null
    wholesaler: string
    wholesalerTone: Tone
    qty: number
    received: number
    /** 引き継ぎの印（AppSheetから引き継ぎ）は出さない */
    note: string
    /** この人が取り消してよいか（発注した本人か、在庫担当・管理者） */
    canCancel: boolean
  } | null
}


export function buildReceiveForm(
  s: AppState,
  target: { orderId: string } | { pid: string },
  me: { id: string; role: Role }
): ReceiveForm | null {
  const o = "orderId" in target ? s.orders.find((x) => x.id === target.orderId) : undefined
  if ("orderId" in target && !o) return null
  const pid = o ? o.pid : (target as { pid: string }).pid
  const p = s.products.find((x) => x.id === pid)
  if (!p) return null
  const { byProduct } = totals(s.moves)
  return {
    product: { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low: false },
    unit: p.unit,
    stock: byProduct.get(pid) ?? 0,
    track: p.track,
    defaultQty: o ? Math.max(1, o.qty - o.rec) : 1,
    order: o
      ? {
          id: o.id,
          orderedOn: monthDayJa(o.ordAt),
          by: personName(s, o.ordBy || o.reqBy),
          wholesaler: s.wholesalers.find((w) => w.id === o.wid)?.name ?? "未設定",
          wholesalerTone: wholesalerTone(s, o.wid),
          qty: o.qty,
          received: o.rec,
          note: visibleNote(o.note),
          canCancel: (o.ordBy || o.reqBy) === me.id || me.role === "buyer" || me.role === "admin",
        }
      : null,
  }
}

/** 物品を選ぶシートの行（使っている物品だけ。品名で絞り、多くても40件） */
export function buildPickProducts(s: AppState, query: string): { product: ProductTile; spec: string }[] {
  const q = query.trim().toLowerCase()
  return s.products
    .filter((p) => p.active && (!q || p.name.toLowerCase().includes(q)))
    .slice(0, 40)
    .map((p) => ({
      product: { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low: false },
      spec: p.spec,
    }))
}

/**
 * 発注リスト：卸業者ごとの、まだ届いていない発注の注文文（元のアプリの shCopy と同じ文面）。
 * メールや FAX に貼り付けて使う。数は「まだ届いていない数」。
 * at を渡すと、その回（同じ時刻にまとめて発注にした分）だけにする。前に送った分を重ねて送らないため
 */
export function buildOrderListText(
  s: AppState,
  wid: string,
  now: Date,
  at?: string
): { wholesaler: string; count: number; text: string } {
  const wholesaler = s.wholesalers.find((w) => w.id === wid)?.name ?? "未設定"
  const os = s.orders.filter((o) => o.wid === wid && isOpen(o) && (at === undefined || o.ordAt === at))
  const [y, m, d] = toYmd(now).split("-").map(Number)
  const lines = os.map((o) => {
    const p = s.products.find((x) => x.id === o.pid)
    return `・${p?.name ?? o.pid}（${p?.spec ?? ""}）　${o.qty - (o.rec || 0)}${p?.unit ?? ""}`
  })
  const text =
    `【発注のお願い】${wholesaler} 御中\n${y}年${m}月${d}日\n\n` +
    lines.join("\n") +
    `\n\n以上 ${os.length}品目\nさいとう内科クリニック`
  return { wholesaler, count: os.length, text }
}

/** その卸業者へのいちばん新しい回の発注の時刻（取り消した分は数えない）。発注がなければ null */
export function latestOrderAt(s: AppState, wid: string): string | null {
  return s.orders.reduce<string | null>(
    (last, o) => (o.wid === wid && o.status !== "取り消し" && (last === null || o.ordAt > last) ? o.ordAt : last),
    null
  )
}

/** ある回に発注した卸業者（卸業者の並び順） */
export function wholesalersOrderedAt(s: AppState, at: string): string[] {
  const ids = new Set(s.orders.filter((o) => o.ordAt === at && isOpen(o)).map((o) => o.wid))
  return s.wholesalers.filter((w) => ids.has(w.id)).map((w) => w.id)
}

/** 使用期限のシート（元のアプリの shExp）。在庫がある期限ごとの数を直す */
export interface ExpiryForm {
  product: ProductTile
  unit: string
  spec: string
  stock: number
  lots: {
    lotId: string
    /** "YYYY-MM-DD"（日付の入力欄の値）。未入力は null */
    exp: string | null
    qty: number
    /** 負なら期限切れ。期限が未入力なら null */
    daysLeft: number | null
  }[]
}

export function buildExpiryForm(s: AppState, pid: string, now: Date): ExpiryForm | null {
  const p = s.products.find((x) => x.id === pid)
  if (!p) return null
  const { byLot, byProduct } = totals(s.moves)
  const today = toYmd(now)
  return {
    product: { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low: false },
    unit: p.unit,
    spec: p.spec,
    stock: byProduct.get(pid) ?? 0,
    lots: s.lots
      .filter((l) => l.pid === pid && (byLot.get(l.id) ?? 0) > 0)
      .sort(byExpiry)
      .map((l) => ({
        lotId: l.id,
        exp: l.exp,
        qty: byLot.get(l.id) ?? 0,
        daysLeft: l.exp ? daysBetween(today, l.exp) : null,
      })),
  }
}

/** 使う人の切り替え（試作用）。使っている人だけ（引き継ぎ用の仮の人は出さない） */
export function buildUserChoices(s: AppState): { id: string; name: string; role: Role }[] {
  return s.users.filter((u) => u.active && !u.system).map((u) => ({ id: u.id, name: u.name, role: u.role }))
}
