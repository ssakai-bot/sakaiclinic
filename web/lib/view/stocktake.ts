// 棚卸しの画面に渡す形（元のアプリの vStock / stChanges と同じ中身）。
// 分類ごとに、使っている物品とアプリの数を並べる。期限を管理する物品は期限ごとに数える
import { byExpiry, type StocktakeChange } from "@/lib/domain/actions"
import { expiryLabel } from "@/lib/domain/dates"
import { totals } from "@/lib/domain/stock"
import type { AppState } from "@/lib/domain/types"

import type { ProductTile } from "./home"
import { productTile } from "./product-image"

export interface StocktakeLot {
  lotId: string
  /** "期限 2026/12/10"（期限が入っていない在庫は「期限不明」） */
  label: string
  /** アプリの数 */
  qty: number
}

export interface StocktakeItem {
  product: ProductTile
  unit: string
  /** 期限ごとに数える物品か */
  track: boolean
  /** アプリの数（期限を管理しない物品は合計で数える） */
  stock: number
  /** 期限を管理する物品の、在庫がある期限 */
  lots: StocktakeLot[]
}

export interface StocktakeCategory {
  id: string
  name: string
  items: StocktakeItem[]
}

export function buildStocktake(s: AppState): StocktakeCategory[] {
  const { byLot, byProduct } = totals(s.moves)
  return [...s.categories]
    .sort((a, b) => a.sort - b.sort)
    .map((c) => ({
      id: c.id,
      name: c.name,
      items: s.products
        .filter((p) => p.active && p.cat === c.id)
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((p) => ({
          product: productTile(p),
          unit: p.unit,
          track: p.track,
          stock: byProduct.get(p.id) ?? 0,
          lots: p.track
            ? s.lots
                .filter((l) => l.pid === p.id && (byLot.get(l.id) ?? 0) !== 0)
                .sort(byExpiry)
                .map((l) => ({
                  lotId: l.id,
                  label: l.exp ? `期限 ${expiryLabel(l.exp)}` : "期限不明",
                  qty: byLot.get(l.id) ?? 0,
                }))
            : [],
        })),
    }))
}

/**
 * 入れた数の置き場所の名前。
 * 期限を管理しない物品は物品ごと（合計）、管理する物品は期限（ロット）ごと、新しく見つかった期限は数と日付
 */
export const entryKey = {
  total: (pid: string) => `p:${pid}`,
  lot: (lotId: string) => `l:${lotId}`,
  newQty: (pid: string) => `n:${pid}`,
  newExp: (pid: string) => `d:${pid}`,
}

/** 入れた数（文字）→ 数。空・読めない字は null（数えていない） */
export function countOf(v: string | undefined): number | null {
  if (v == null || v.trim() === "") return null
  const n = Number.parseInt(v, 10)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** 数えた物品か（日付だけは数えたことにしない） */
export function isCounted(item: StocktakeItem, entries: Record<string, string>): boolean {
  const pid = item.product.id
  if (!item.track) return countOf(entries[entryKey.total(pid)]) != null
  return (
    item.lots.some((l) => countOf(entries[entryKey.lot(l.lotId)]) != null) ||
    countOf(entries[entryKey.newQty(pid)]) != null
  )
}

/** 入れた数とアプリの数のずれ（確定すると、これを「棚卸し調整」として記録する） */
export function stocktakeChanges(cats: readonly StocktakeCategory[], entries: Record<string, string>): StocktakeChange[] {
  const out: StocktakeChange[] = []
  for (const c of cats) {
    for (const item of c.items) {
      const pid = item.product.id
      if (!item.track) {
        const n = countOf(entries[entryKey.total(pid)])
        // 期限を管理しない物品は、期限なしのロットで合計を合わせる（無ければ作る）
        if (n != null && n !== item.stock) out.push({ pid, lotId: null, exp: null, diff: n - item.stock })
        continue
      }
      for (const l of item.lots) {
        const n = countOf(entries[entryKey.lot(l.lotId)])
        if (n != null && n !== l.qty) out.push({ pid, lotId: l.lotId, exp: null, diff: n - l.qty })
      }
      const add = countOf(entries[entryKey.newQty(pid)])
      if (add) out.push({ pid, lotId: null, exp: entries[entryKey.newExp(pid)] || null, diff: add })
    }
  }
  return out
}
