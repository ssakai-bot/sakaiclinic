// 購入の統計（管理 > 購入の統計。元のアプリの histCalc / vStats と同じ計算）。
// 購入の記録は今の発注管理データベース（Excel）の購入履歴（purchase-history.json）。
// 金額は実際に払った額ではなく、購入数 × 物品の見積単価。年度は9月〜翌年8月
import type { AppState, Product } from "@/lib/domain/types"
import purchaseHistory from "@/lib/demo/purchase-history.json"

import type { ProductTile } from "./home"
import { productTile } from "./product-image"

interface History {
  quoteName: string
  names: Record<string, string>
  /** [日付 "2025-04-03", JAN（JAN の無い物品は物品ID）, 数, 卸 "A"＝アルフレッサ／"M"＝メディセオ] */
  rows: [string, string, number, string][]
}
const HISTORY = purchaseHistory as unknown as History

/** 統計の金額の元になっている見積の名前 */
export function statsQuoteName(s: AppState): string {
  return s.quoteName ?? HISTORY.quoteName
}

interface PurchaseRow {
  /** "2025-04" */
  m: string
  jan: string
  n: number
  wid: string
  p: Product | null
  price: number | null
  amt: number | null
}

function purchaseRows(s: AppState): PurchaseRow[] {
  const byKey = new Map<string, Product>()
  for (const p of s.products) {
    if (p.jan) byKey.set(p.jan, p)
    byKey.set(p.id, p)
  }
  return HISTORY.rows.map(([d, jan, n, w]) => {
    const p = byKey.get(jan) ?? null
    const wid = w === "A" ? "W-001" : "W-002"
    let price: number | null = null
    if (p) {
      const q = p.quote ?? {}
      if (q[wid] != null) price = q[wid]
      else {
        // 買った卸の単価が無ければ、ほかの卸の一番安い単価で見積もる
        const vals = Object.values(q).filter((v) => v != null)
        if (vals.length) price = Math.min(...vals)
      }
    }
    return { m: d.slice(0, 7), jan, n, wid, p, price, amt: price == null ? null : price * n }
  })
}

/** 年度（9月〜翌年8月。2025年度＝2025年9月〜2026年8月） */
const fyOf = (m: string) => (Number(m.slice(5)) >= 9 ? Number(m.slice(0, 4)) : Number(m.slice(0, 4)) - 1)
const fyMonths = (fy: number) =>
  Array.from({ length: 12 }, (_, i) => {
    const mo = 9 + i
    return mo > 12 ? `${fy + 1}-${String(mo - 12).padStart(2, "0")}` : `${fy}-${String(mo).padStart(2, "0")}`
  })
const prevYm = (m: string) => `${Number(m.slice(0, 4)) - 1}-${m.slice(5)}`
/** "2026-03" → "3月" */
export const monthLabel = (m: string) => `${Number(m.slice(5))}月`

const sum = <T,>(a: readonly T[], f: (x: T) => number | null) => a.reduce((t, x) => t + (f(x) ?? 0), 0)

export interface StatsBase {
  /** データのある年度（新しい順） */
  years: number[]
  year: number
  /** この年度の12か月 */
  months: string[]
  /** この年度でデータのある月 */
  have: string[]
}

export function statsBase(s: AppState, wanted: number | null): StatsBase & { rows: PurchaseRow[]; allMonths: Set<string> } {
  const rows = purchaseRows(s)
  const allMonths = new Set(rows.map((r) => r.m))
  const years = [...new Set([...allMonths].map(fyOf))].sort((a, b) => b - a)
  const year = wanted != null && years.includes(wanted) ? wanted : years[0]
  const months = fyMonths(year)
  return { years, year, months, have: months.filter((m) => allMonths.has(m)), rows, allMonths }
}

/** ---- 毎月いくら ---- */
export interface MoneyView {
  total: number
  perMonth: number
  /** 去年の同じ月と比べられる月 */
  compared: string[]
  comparedNow: number
  comparedPrev: number
  rows: { m: string; label: string; has: boolean; amt: number; prevHas: boolean; prevAmt: number }[]
  /** 棒の長さの基準（この年度と去年の同じ月の一番大きい金額） */
  max: number
}

export function moneyView(s: AppState, year: number | null): StatsBase & MoneyView {
  const b = statsBase(s, year)
  const monthAmt = (m: string) => sum(b.rows.filter((r) => r.m === m), (r) => r.amt)
  const inMonths = (ms: readonly string[]) => b.rows.filter((r) => ms.includes(r.m))
  const total = sum(inMonths(b.have), (r) => r.amt)
  const compared = b.have.filter((m) => b.allMonths.has(prevYm(m)))
  return {
    years: b.years,
    year: b.year,
    months: b.months,
    have: b.have,
    total,
    perMonth: total / (b.have.length || 1),
    compared,
    comparedNow: sum(inMonths(compared), (r) => r.amt),
    comparedPrev: sum(inMonths(compared.map(prevYm)), (r) => r.amt),
    rows: b.months.map((m) => ({
      m,
      label: `${Number(m.slice(0, 4))}年${monthLabel(m)}`,
      has: b.allMonths.has(m),
      amt: monthAmt(m),
      prevHas: b.allMonths.has(prevYm(m)),
      prevAmt: monthAmt(prevYm(m)),
    })),
    max: Math.max(1, ...b.months.map(monthAmt), ...b.months.map((m) => monthAmt(prevYm(m)))),
  }
}

/** ---- 何を何個 ---- */
export interface ItemsRow {
  product: ProductTile
  unit: string
  /** 月 → 数 */
  byMonth: Record<string, number>
  n: number
  amt: number
}

export interface ItemsView {
  rows: ItemsRow[]
  /** アプリに物品がない購入（JAN が合わない） */
  unknown: { jan: string; name: string; n: number; count: number }[]
}

export function itemsView(s: AppState, year: number | null, sort: "n" | "amt"): StatsBase & ItemsView {
  const b = statsBase(s, year)
  const rows = b.rows.filter((r) => b.have.includes(r.m))
  const map = new Map<string, ItemsRow>()
  const unknown = new Map<string, { jan: string; name: string; n: number; count: number }>()
  for (const r of rows) {
    if (!r.p) {
      const u = unknown.get(r.jan) ?? { jan: r.jan, name: HISTORY.names[r.jan] ?? r.jan, n: 0, count: 0 }
      u.n += r.n
      u.count += 1
      unknown.set(r.jan, u)
      continue
    }
    const x = map.get(r.p.id) ?? { product: productTile(r.p), unit: r.p.unit, byMonth: {}, n: 0, amt: 0 }
    x.byMonth[r.m] = (x.byMonth[r.m] ?? 0) + r.n
    x.n += r.n
    x.amt += r.amt ?? 0
    map.set(r.p.id, x)
  }
  return {
    years: b.years,
    year: b.year,
    months: b.months,
    have: b.have,
    rows: [...map.values()].sort((a, z) => z[sort] - a[sort]),
    unknown: [...unknown.values()].sort((a, z) => z.count - a.count),
  }
}

/** ---- 定数の参考 ---- */
export type ParJudge = "few" | "many" | "fit" | "none"
export const PAR_JUDGE_LABEL: Record<ParJudge, string> = { few: "少なめ", many: "多め", fit: "ちょうど", none: "買っていない" }

export interface ParView {
  /** データの月数（6か月未満なら参考程度） */
  monthCount: number
  rows: { product: ProductTile; unit: string; par: number; avg: number; judge: ParJudge }[]
  counts: Record<ParJudge, number>
}

export function parView(s: AppState, year: number | null): StatsBase & ParView {
  const b = statsBase(s, year)
  const nm = b.have.length || 1
  const bought = new Map<string, number>()
  for (const r of b.rows) if (r.p && b.have.includes(r.m)) bought.set(r.p.id, (bought.get(r.p.id) ?? 0) + r.n)
  const order: Record<ParJudge, number> = { few: 0, many: 1, fit: 2, none: 3 }
  const rows = s.products
    .filter((p) => p.active && p.par != null && p.par > 0)
    .map((p) => {
      const n = bought.get(p.id)
      const avg = n ? n / nm : 0
      const par = p.par as number
      // 定数が月平均より少ない＝少なめ、月平均の2倍をこえる（定数2以上）＝多め、それ以外＝ちょうど
      const judge: ParJudge = !n ? "none" : par < avg ? "few" : par / avg > 2 && par >= 2 ? "many" : "fit"
      return { product: productTile(p), unit: p.unit, par, avg, judge }
    })
    .sort((a, z) => order[a.judge] - order[z.judge] || (a.avg ? a.par / a.avg : 99) - (z.avg ? z.par / z.avg : 99))
  const counts = { few: 0, many: 0, fit: 0, none: 0 }
  for (const r of rows) counts[r.judge] += 1
  return { years: b.years, year: b.year, months: b.months, have: b.have, monthCount: b.have.length, rows, counts }
}

/** ---- 卸の分け方 ---- */
export interface WholesalerView {
  wholesalers: { id: string; name: string; actual: number; best: number }[]
  actualTotal: number
  bestTotal: number
  /** 他の卸のほうが安い物（安くなる金額の大きい順に20件） */
  savings: {
    product: ProductTile
    unit: string
    from: string
    fromPrice: number
    to: string
    toPrice: number
    n: number
    saved: number
  }[]
  savingsCount: number
}

export function wholesalerView(s: AppState, year: number | null): StatsBase & WholesalerView {
  const b = statsBase(s, year)
  const name = (id: string) => s.wholesalers.find((w) => w.id === id)?.name ?? id
  const actual = new Map<string, number>()
  const best = new Map<string, number>()
  let actualTotal = 0
  let bestTotal = 0
  const save = new Map<string, WholesalerView["savings"][number]>()
  for (const r of b.rows) {
    if (!r.p || r.amt == null || r.price == null || !b.have.includes(r.m)) continue
    const vals = Object.entries(r.p.quote ?? {}).filter(([, v]) => v != null)
    // 単価の桁が違う物（入力の違いかもしれない）は比べない
    const prices = vals.map(([, v]) => v)
    const outlier = vals.length >= 2 && Math.min(...prices) < Math.max(...prices) / 5
    actual.set(r.wid, (actual.get(r.wid) ?? 0) + r.amt)
    actualTotal += r.amt
    let bw = r.wid
    let bp = r.price
    if (!outlier)
      for (const [w, v] of vals)
        if (v < bp) {
          bw = w
          bp = v
        }
    best.set(bw, (best.get(bw) ?? 0) + bp * r.n)
    bestTotal += bp * r.n
    if (bw !== r.wid) {
      const x = save.get(r.p.id) ?? {
        product: productTile(r.p),
        unit: r.p.unit,
        from: name(r.wid),
        fromPrice: r.price,
        to: name(bw),
        toPrice: bp,
        n: 0,
        saved: 0,
      }
      x.n += r.n
      x.saved += (r.price - bp) * r.n
      save.set(r.p.id, x)
    }
  }
  const savings = [...save.values()].sort((a, z) => z.saved - a.saved)
  return {
    years: b.years,
    year: b.year,
    months: b.months,
    have: b.have,
    wholesalers: s.wholesalers.map((w) => ({ id: w.id, name: w.name, actual: actual.get(w.id) ?? 0, best: best.get(w.id) ?? 0 })),
    actualTotal,
    bestTotal,
    savings: savings.slice(0, 20),
    savingsCount: savings.length,
  }
}

/** 金額を「12.3万円」に */
export function man(v: number): string {
  return `${(v / 10000).toFixed(1)}万円`
}
