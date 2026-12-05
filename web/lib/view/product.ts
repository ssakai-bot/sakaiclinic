// 物品の詳細・使用の登録などのシートに渡す形（ホームと同じく、画面は AppState を直接読まない）
import { byExpiry, defaultOrderQty } from "@/lib/domain/actions"
import { daysBetween, expiryLabel, monthDayJa, toYmd } from "@/lib/domain/dates"
import { isOpen, stockState, STOCK_STATE_LABEL, totals, type StockStateKey } from "@/lib/domain/stock"
import type { AppState, MoveType, Role } from "@/lib/domain/types"

import { wholesalerTone, type ProductTile, type Tone } from "./home"

export interface LotRow {
  lotId: string
  /** "2026/12/10"（期限を管理しない分は "期限なし"） */
  expiry: string
  /** 負なら期限切れ。期限なしは null */
  daysLeft: number | null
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
  user: string
  cancelled: boolean
}

export interface ProductDetail {
  product: ProductTile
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
  const state = stockState(p, stock, hasOpen)
  const whName = (id: string) => s.wholesalers.find((w) => w.id === id)?.name ?? "未設定"
  const userName = (id: string) => s.users.find((u) => u.id === id)?.name ?? "不明"
  const isNurse = role === "staff"

  const lots: LotRow[] = s.lots
    .filter((l) => l.pid === pid && (byLot.get(l.id) ?? 0) !== 0)
    .sort(byExpiry)
    .map((l) => ({
      lotId: l.id,
      expiry: expiryLabel(l.exp),
      daysLeft: l.exp ? daysBetween(today, l.exp) : null,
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
          user: userName(m.user),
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
      img: p.img ? `/${p.img}` : null,
      cat: p.cat,
      low: state === "low",
    },
    unit: p.unit,
    stock,
    state,
    stateLabel: STOCK_STATE_LABEL[state],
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
  /** この卸業者の見積単価（円）。未登録か、現場看護師には null */
  price: number | null
}

export interface OrderForm {
  product: ProductTile
  unit: string
  stock: number
  /** 最初に入れておく数（定数まで足りない分） */
  defaultQty: number
  /** 最初に選んでおく卸業者（いつもの卸業者。使っていなければ先頭） */
  defaultWid: string
  wholesalers: OrderWholesaler[]
  showPrice: boolean
  /** まだ届いていない同じ物品の発注（二重発注の注意に使う） */
  pending: { orderId: string; orderedOn: string; by: string; qty: number; received: number }[]
}

export function buildOrderForm(s: AppState, pid: string, role: Role): OrderForm | null {
  const p = s.products.find((x) => x.id === pid)
  if (!p) return null
  const { byProduct } = totals(s.moves)
  const stock = byProduct.get(pid) ?? 0
  const pending = s.orders.filter((o) => o.pid === pid && isOpen(o))
  const showPrice = role !== "staff"
  const wholesalers = s.wholesalers
    .filter((w) => w.active)
    .map((w) => ({ id: w.id, name: w.name, tone: wholesalerTone(s, w.id), price: showPrice ? (p.quote[w.id] ?? null) : null }))
  const userName = (id: string) => s.users.find((u) => u.id === id)?.name ?? "不明"
  return {
    product: { id: p.id, name: p.name, img: p.img ? `/${p.img}` : null, cat: p.cat, low: false },
    unit: p.unit,
    stock,
    defaultQty: defaultOrderQty(p.par, p.oqd, stock),
    defaultWid: wholesalers.some((w) => w.id === p.wh) ? p.wh : (wholesalers[0]?.id ?? p.wh),
    wholesalers,
    showPrice,
    pending: pending.map((o) => ({
      orderId: o.id,
      orderedOn: monthDayJa(o.ordAt),
      by: userName(o.ordBy || o.reqBy),
      qty: o.qty,
      received: o.rec,
    })),
  }
}
