// ホーム画面に渡す形。画面の部品は AppState を直接読まず、ここで作った形だけを受け取る。
// （データの置き場所が localStorage でも Supabase でも、画面のコードを変えずに済むように）
import { addDays, daysBetween, expiryLabel, monthDayJa, toYmd } from "@/lib/domain/dates"
import { isSimple } from "@/lib/domain/simple"
import { isOpen, stockState, totals } from "@/lib/domain/stock"
import type { AppState, Product } from "@/lib/domain/types"

import { personName, visibleNote } from "./user-name"
import { productImageSrc } from "./product-image"

/** 写真の枠に出す1品 */
export interface ProductTile {
  id: string
  name: string
  /** "/img/P-001.jpg"。写真がない物は null */
  img: string | null
  /** Category.id（写真がないときのアイコン） */
  cat: string
  low: boolean
}

export interface OrderedRow {
  orderId: string
  product: ProductTile
  /** "12月3日" */
  orderedOn: string
  qty: number
  received: number
  unit: string
  /** 発注したときのメモ。なければ空 */
  note: string
}

/** 卸業者を見分ける色の番号（globals.css の tone-1〜5）。卸業者は多くても4〜5社 */
export type Tone = 1 | 2 | 3 | 4 | 5
const TONE_COUNT = 5

/** 卸業者の色はここだけで決める：卸業者の一覧の並び順（n 番目 → tone-(n%5+1)）。どの画面でも同じ社は同じ色 */
export function wholesalerTone(s: Pick<AppState, "wholesalers">, wid: string): Tone {
  return ((Math.max(0, s.wholesalers.findIndex((w) => w.id === wid)) % TONE_COUNT) + 1) as Tone
}

/** 卸業者ごとのまとまり */
/**
 * 使用期限の残り日数 → バッジの色。7日以内・期限切れは赤（low）、ホームの「期限間近」の範囲（設定の日数）は琥珀（warn）、
 * それより先は色を付けない（outline）。先の期限まで琥珀にすると、どれも「注意」に見えて本当に近い物が埋もれる
 */
export function expiryBadge(daysLeft: number, expiryDays: number): "low" | "warn" | "outline" {
  if (daysLeft <= 7) return "low"
  return daysLeft <= expiryDays ? "warn" : "outline"
}

export interface OrderedGroup {
  wholesalerId: string
  name: string
  tone: Tone
  rows: OrderedRow[]
}

export interface DeliveredRow {
  orderId: string
  product: ProductTile
  /** "12月2日" */
  deliveredOn: string
  qty: number
  unit: string
  wholesaler: string
  /** 卸業者の色（発注済みのカードと同じ番号） */
  wholesalerTone: Tone
  /** 発注した人。引き継ぎ（AppSheet）の記録は null（名前を出さない） */
  orderedBy: string | null
}

export interface ExpiringRow {
  lotId: string
  product: ProductTile
  /** "2026/12/10" */
  expiry: string
  /** 負なら期限切れ */
  daysLeft: number
  remaining: number
  unit: string
  /** すでに発注している */
  ordering: boolean
}

/** 検索で絞り込むための1品（文字はすべて小文字にしてつないである） */
export interface SearchItem extends ProductTile {
  haystack: string
  fav: boolean
}

/** ホームの絞り込みの分類（使っている物品がある分類だけ、並び順どおり） */
export interface CategoryChip {
  id: string
  name: string
}

export interface HomeView {
  /** シンプル表示（発注と入荷だけ）。定数以下は空になる */
  simple: boolean
  expiryDays: number
  /** 定数を下回っていて、まだ発注していない物 */
  low: ProductTile[]
  ordered: OrderedGroup[]
  orderedCount: number
  /** 直近 recentDays 日に納品された物 */
  delivered: DeliveredRow[]
  recentDays: number
  expiring: ExpiringRow[]
  /** 使っている物品すべて（分類の並び順・物品ID順） */
  search: SearchItem[]
  /** 使っている物品の数（シンプル表示の「物品」の数） */
  activeCount: number
  categories: CategoryChip[]
}

/** 看護師にも見せる、納品済みの期間（日） */
export const RECENT_DAYS = 14

export function buildHomeView(s: AppState, now: Date): HomeView {
  const today = toYmd(now)
  const { byLot, byProduct } = totals(s.moves)
  const openPids = new Set(s.orders.filter(isOpen).map((o) => o.pid))
  const catSort = new Map(s.categories.map((c) => [c.id, c.sort]))
  const productOf = new Map(s.products.map((p) => [p.id, p]))
  const whName = (id: string) => s.wholesalers.find((w) => w.id === id)?.name ?? "未設定"
  const whTone = (id: string) => wholesalerTone(s, id)

  const simple = isSimple(s.settings)
  const isLow = (p: Product) => stockState(p, byProduct.get(p.id) ?? 0, openPids.has(p.id), simple) === "low"
  const tile = (p: Product): ProductTile => ({
    id: p.id,
    name: p.name,
    img: productImageSrc(p.img),
    cat: p.cat,
    low: isLow(p),
  })

  const active = s.products
    .filter((p) => p.active)
    .sort((a, b) => (catSort.get(a.cat) ?? 99) - (catSort.get(b.cat) ?? 99) || a.id.localeCompare(b.id))

  // 発注済み（未納品）を卸業者ごとに。色は卸業者の並び順で決める（ひと目で見分ける）
  const open = s.orders.filter(isOpen)
  const ordered: OrderedGroup[] = [...new Set(open.map((o) => o.wid))].sort().map((wid) => {
    return {
      wholesalerId: wid,
      name: whName(wid),
      tone: whTone(wid),
      rows: open
        .filter((o) => o.wid === wid)
        .flatMap((o) => {
          const p = productOf.get(o.pid)
          return p ? [{ orderId: o.id, product: tile(p), orderedOn: monthDayJa(o.ordAt), qty: o.qty, received: o.rec, unit: p.unit, note: visibleNote(o.note) }] : []
        }),
    }
  })

  const since = addDays(today, -RECENT_DAYS)
  const delivered: DeliveredRow[] = s.orders
    .filter((o) => o.status === "納品済み" && o.doneAt && toYmd(new Date(o.doneAt)) >= since)
    .sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""))
    .flatMap((o) => {
      const p = productOf.get(o.pid)
      if (!p || !o.doneAt) return []
      return [{ orderId: o.id, product: tile(p), deliveredOn: monthDayJa(o.doneAt), qty: o.qty, unit: p.unit, wholesaler: whName(o.wid), wholesalerTone: whTone(o.wid), orderedBy: personName(s, o.ordBy || o.reqBy) }]
    })

  const days = s.settings.expiryDays
  const expiring: ExpiringRow[] = s.lots
    .filter((l): l is typeof l & { exp: string } => l.exp != null)
    .filter((l) => (byLot.get(l.id) ?? 0) > 0 && daysBetween(today, l.exp) <= days)
    .flatMap((l) => {
      const p = productOf.get(l.pid)
      if (!p || !p.active || !p.track) return []
      return [{ lotId: l.id, product: tile(p), expiry: expiryLabel(l.exp), daysLeft: daysBetween(today, l.exp), remaining: byLot.get(l.id) ?? 0, unit: p.unit, ordering: openPids.has(p.id) }]
    })
    .sort((a, b) => a.daysLeft - b.daysLeft)

  return {
    simple,
    expiryDays: days,
    low: active.filter(isLow).map(tile),
    ordered,
    orderedCount: open.length,
    delivered,
    recentDays: RECENT_DAYS,
    expiring,
    activeCount: active.length,
    search: active.map((p) => ({ ...tile(p), fav: !!p.fav, haystack: [p.name, p.maker, p.spec, p.id, p.jan].join(" ").toLowerCase() })),
    categories: [...s.categories]
      .sort((a, b) => a.sort - b.sort)
      .filter((c) => active.some((p) => p.cat === c.id))
      .map((c) => ({ id: c.id, name: c.name })),
  }
}
