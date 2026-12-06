// 在庫の数と状態の計算（元のアプリの agg / openOrders / pstate と同じ決まり）
import type { Move, Order, OrderStatus, Product } from "./types"

export interface Totals {
  /** Lot.id → 数 */
  byLot: Map<string, number>
  /** Product.id → 数 */
  byProduct: Map<string, number>
}

/** 出入りの記録を足し上げて、いまの在庫数を出す */
export function totals(moves: readonly Move[]): Totals {
  const byLot = new Map<string, number>()
  const byProduct = new Map<string, number>()
  for (const m of moves) {
    byLot.set(m.lotId, (byLot.get(m.lotId) ?? 0) + m.qty)
    byProduct.set(m.pid, (byProduct.get(m.pid) ?? 0) + m.qty)
  }
  return { byLot, byProduct }
}

/** まだ届ききっていない発注 */
export const OPEN_STATUSES: readonly OrderStatus[] = ["発注済み", "一部納品"]

export function isOpen(o: Order): boolean {
  return OPEN_STATUSES.includes(o.status)
}

/** 在庫の状態。発注中 → 目安なし → 少ない → 足りている の順に判定する */
export type StockStateKey = "req" | "none" | "low" | "ok"

export const STOCK_STATE_LABEL: Record<StockStateKey, string> = {
  req: "発注中",
  none: "目安なし",
  low: "少ない",
  ok: "足りている",
}

/** simple：シンプル表示。定数を使わないので、発注中でなければ「目安なし」（画面には状態の名前を出さない） */
export function stockState(p: Product, qty: number, hasOpenOrder: boolean, simple = false): StockStateKey {
  if (hasOpenOrder) return "req"
  if (simple || p.par == null) return "none"
  if (qty < p.par) return "low"
  return "ok"
}
