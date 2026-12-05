// 管理の画面に渡す形（元のアプリの vAdmin と同じ中身）。
// 物品の一覧・使う物品・期限の対象・期限の一覧は、分類ごとに物品を並べる
import { byExpiry } from "@/lib/domain/actions"
import { daysBetween, expiryLabel } from "@/lib/domain/dates"
import { totals } from "@/lib/domain/stock"
import type { AppState, Product } from "@/lib/domain/types"

import type { ProductTile } from "./home"
import { productTile } from "./product-image"

/** 分類の並び順に、物品をまとめる（物品は ID 順）。物品が無い分類は出さない */
export function groupByCategory<T>(
  s: AppState,
  items: readonly T[],
  productOf: (x: T) => Product
): { id: string; name: string; items: T[] }[] {
  return [...s.categories]
    .sort((a, b) => a.sort - b.sort)
    .map((c) => ({
      id: c.id,
      name: c.name,
      items: items
        .filter((x) => productOf(x).cat === c.id)
        .sort((a, b) => productOf(a).id.localeCompare(productOf(b).id)),
    }))
    .filter((c) => c.items.length)
}

export interface ExpiryListRow {
  product: ProductTile
  unit: string
  /** 在庫の数 */
  qty: number
  /** 一番近い期限 "2026/12/10"。期限の入った在庫が無ければ null */
  nearest: string | null
  /** 期限が入っていない在庫がある */
  missing: boolean
  /** 一番近い期限が過ぎている */
  expired: boolean
}

/** 期限の一覧：使っていて、期限を入れる物品 */
export function expiryListRows(s: AppState, today: string): { product: Product; row: ExpiryListRow }[] {
  const { byLot, byProduct } = totals(s.moves)
  return s.products
    .filter((p) => p.active && p.track)
    .map((p) => {
      const lots = s.lots.filter((l) => l.pid === p.id && (byLot.get(l.id) ?? 0) > 0).sort(byExpiry)
      const qty = byProduct.get(p.id) ?? 0
      const near = lots.find((l) => l.exp)
      return {
        product: p,
        row: {
          product: productTile(p),
          unit: p.unit,
          qty,
          nearest: near?.exp ? expiryLabel(near.exp) : null,
          missing: qty > 0 && lots.some((l) => !l.exp),
          expired: near?.exp ? daysBetween(today, near.exp) < 0 : false,
        },
      }
    })
}
