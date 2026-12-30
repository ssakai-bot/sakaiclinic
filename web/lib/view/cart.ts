// カゴ（発注の前に、必要な物を入れておく）の画面に渡す形。
// 午前・午後の発注の時間に、在庫担当・管理者（または代理の現場看護師）がまとめて発注にする（lib/domain/actions.ts の placeCart）
import { monthDayJa } from "@/lib/domain/dates"
import { isOpen } from "@/lib/domain/stock"
import { canPlaceOrder, type AppState, type User } from "@/lib/domain/types"

import { productImageSrc } from "./product-image"
import { personName } from "./user-name"
import { wholesalerTone, type ProductTile, type Tone } from "./home"

export interface CartRow {
  pid: string
  product: ProductTile
  qty: number
  unit: string
  note: string
  /** 最後にカゴへ入れた人。引き継ぎの仮の人は null */
  by: string | null
  byId: string
  /** "12月21日" */
  addedOn: string
  /** 単価（見られる人だけ。単価が未登録なら null） */
  price: number | null
  /** まだ届いていない同じ物品の発注（二重発注の注意に使う）。数の合計 */
  openQty: number
}

export interface CartGroup {
  wholesalerId: string
  name: string
  tone: Tone
  rows: CartRow[]
  /** 見られる人だけ。1つでも単価が未登録なら null */
  total: number | null
}

export interface CartView {
  groups: CartGroup[]
  /** カゴの品数 */
  count: number
  /** 卸業者の数 */
  wholesalerCount: number
  /** 発注にできるのは、在庫担当・管理者と代理の現場看護師（ほかの現場看護師は入れるだけ） */
  canPlace: boolean
  /** 単価を出す（現場看護師には出さない） */
  showPrice: boolean
}

/** いまの発注の時間（午前・午後）。正午より前が午前 */
export function orderSlot(now: Date): "午前" | "午後" {
  return now.getHours() < 12 ? "午前" : "午後"
}

export function buildCartView(s: AppState, me: Pick<User, "role" | "canOrder">): CartView {
  const showPrice = me.role !== "staff"
  const productOf = new Map(s.products.map((p) => [p.id, p]))
  const openQty = new Map<string, number>()
  for (const o of s.orders.filter(isOpen)) openQty.set(o.pid, (openQty.get(o.pid) ?? 0) + o.qty - o.rec)

  const rows = (s.cart ?? []).flatMap((c) => {
    const p = productOf.get(c.pid)
    if (!p) return []
    const price = showPrice ? (p.quote[c.wid] ?? null) : null
    const row: CartRow = {
      pid: c.pid,
      product: { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low: false },
      qty: c.qty,
      unit: p.unit,
      note: c.note,
      by: personName(s, c.by),
      byId: c.by,
      addedOn: monthDayJa(c.at),
      price,
      openQty: openQty.get(c.pid) ?? 0,
    }
    return [{ wid: c.wid, row }]
  })

  const order = new Map(s.wholesalers.map((w, i) => [w.id, i]))
  const groups: CartGroup[] = [...new Set(rows.map((r) => r.wid))]
    .sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99))
    .map((wid) => {
      const own = rows.filter((r) => r.wid === wid).map((r) => r.row)
      return {
        wholesalerId: wid,
        name: s.wholesalers.find((w) => w.id === wid)?.name ?? "未設定",
        tone: wholesalerTone(s, wid),
        rows: own,
        total: showPrice && own.every((r) => r.price != null) ? own.reduce((n, r) => n + (r.price ?? 0) * r.qty, 0) : null,
      }
    })
  return {
    groups,
    count: rows.length,
    wholesalerCount: groups.length,
    canPlace: canPlaceOrder(me),
    showPrice,
  }
}
