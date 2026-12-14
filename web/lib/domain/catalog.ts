// 「発注先リスト」の Excel を、JAN コードで引ける形にする。
// 見出しの行に「JANコード」「商品名」がある表を読み、卸業者の名前の列（アルフレッサ など）を単価、
// 「採択」の列をいつもの卸業者にする。同じ JAN の行は1つにまとめる
import type { Sheet } from "@/lib/xlsx"

import { isJan } from "./barcode"
import type { Wholesaler } from "./types"

export interface CatalogItem {
  jan: string
  name: string
  spec: string
  maker: string
  /** いつもの卸業者。決まっていなければ null */
  wh: string | null
  quote: Record<string, number>
}

const norm = (s: string) => s.normalize("NFKC").replace(/\s+/g, " ").trim()

/** 「８０００… クリニーレッグバッグ」のような、先頭の製品番号を分ける（物品の「規格」に入れる） */
function splitCode(item: string): { name: string; spec: string } {
  const m = /^([0-9][0-9A-Z-]{3,})\s*(?=\D)(.+)$/.exec(item)
  return m ? { spec: m[1], name: m[2].trim() } : { spec: "", name: item }
}

export function buildCatalog(
  sheets: Sheet[],
  wholesalers: readonly Wholesaler[]
): CatalogItem[] {
  const items = new Map<string, CatalogItem>()
  for (const sheet of sheets) {
    const at = sheet.rows.findIndex((r) => {
      const v = Object.values(r).map(norm)
      return v.includes("JANコード") && v.includes("商品名")
    })
    if (at < 0) continue
    const col = new Map(
      Object.entries(sheet.rows[at]).map(([c, v]) => [norm(v), c])
    )
    const cell = (r: Record<string, string>, head: string) =>
      norm(r[col.get(head) ?? ""] ?? "")
    for (const r of sheet.rows.slice(at + 1)) {
      const jan = cell(r, "JANコード").replace(/\D/g, "")
      const title = cell(r, "商品名")
      if (!isJan(jan) || !title) continue
      const item = items.get(jan) ?? {
        jan,
        ...splitCode(title),
        maker: cell(r, "メーカー名"),
        wh: null,
        quote: {},
      }
      for (const w of wholesalers) {
        const price = Number(cell(r, norm(w.name)).replace(/,/g, ""))
        if (price > 0) item.quote[w.id] ??= price
      }
      const pick = cell(r, "採択")
      item.wh ??= wholesalers.find((w) => norm(w.name) === pick)?.id ?? null
      items.set(jan, item)
    }
  }
  return [...items.values()]
}
