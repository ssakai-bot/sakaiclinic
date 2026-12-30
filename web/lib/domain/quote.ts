// 見積依頼データの出力（CSV を作る）と、見積の取り込み（卸業者が返した CSV を読む）の計算。
// 元のアプリの quoteRows / downloadCsv / parseCsv / readQuoteFiles / planQuote と同じ決まり
import type { AppState, Product } from "./types"

/** いまの発注先の単価（wid を渡せばその卸の単価） */
export function priceOf(p: Pick<Product, "quote" | "wh">, wid?: string): number | null {
  return p.quote?.[wid ?? p.wh] ?? null
}

/** 出力先："all"（3社まとめて）か卸業者の ID */
export type ExportTarget = string

export function lastExportOf(s: AppState, target: ExportTarget): string | null {
  return s.lastExport?.[target] ?? null
}

/** 前回の出力のあとにアプリで足した物品か（備考に「新規」と入れる） */
export function isNewSince(s: AppState, p: Product, target: ExportTarget): boolean {
  if (!p.addedAt) return false
  const last = lastExportOf(s, target)
  return !last || p.addedAt > last
}

/** 出力する表：使っている物品を、分類の並び → ID の順に */
export function quoteRows(s: AppState, target: ExportTarget): { head: string[]; rows: string[][]; list: Product[] } {
  const cats = new Map(s.categories.map((c) => [c.id, c]))
  const list = s.products
    .filter((p) => p.active)
    .sort((a, b) => (cats.get(a.cat)?.sort ?? 99) - (cats.get(b.cat)?.sort ?? 99) || a.id.localeCompare(b.id))
  const whs = s.wholesalers.filter((w) => w.active && (target === "all" || w.id === target))
  const head = ["分類", "JANコード", "商品名", "メーカー名", "薬価", ...whs.map((w) => (target === "all" ? w.name : `${w.name} 単価`)), "備考"]
  const rows = list.map((p) => [
    cats.get(p.cat)?.name ?? "",
    p.jan || "",
    [p.name, p.spec].filter(Boolean).join(" "),
    p.maker || "",
    "",
    ...whs.map(() => ""),
    p.id + (isNewSince(s, p, target) ? " 新規" : ""),
  ])
  return { head, rows, list }
}

/**
 * CSV の文字（Excel で開けるよう、先頭に BOM、改行は CRLF）。
 * JANコード（2列目）は Excel で数値として扱われ桁が崩れるので、データの行は ="..." で文字として渡す
 */
export function toCsv(head: readonly string[], rows: readonly (readonly string[])[]): string {
  const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const lines = [head, ...rows].map((r, i) => r.map((v, j) => (i && j === 1 && v ? `="${v}"` : cell(v))).join(","))
  return `﻿${lines.join("\r\n")}\r\n`
}

/** CSV を読む（"..." の中の , と改行、"" に対応）。="..."（JANコード）は中身だけにする */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else q = false
      } else cell += c
    } else if (c === '"') q = true
    else if (c === ",") {
      row.push(cell)
      cell = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += c
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.map((r) => r.map((v) => v.replace(/^="(.*)"$/, "$1").trim()))
}

/** 単価の欄 → 数。空欄は null（その卸の見積なし）、読めない字は NaN */
export function toPrice(v: string | undefined): number | null {
  const s = String(v ?? "").replace(/[,，円¥￥\s]/g, "")
  if (s === "") return null
  const n = Number(s.normalize("NFKC"))
  return n >= 0 ? n : Number.NaN
}

export interface QuoteFileInfo {
  name: string
  /** 読めなかった理由 */
  err?: string
  rows?: number
  /** 単価の入っていた卸業者の名前 */
  whs?: string[]
}

export interface QuoteImport {
  /** 物品 ID → 卸業者 ID → 単価（null は「見積なし」） */
  prices: Record<string, Record<string, number | null>>
  /** ファイルに列のあった卸業者 */
  seenWh: string[]
  unmatched: { file: string; name: string; id: string; jan: string }[]
  bad: { pid: string; name: string; wid: string; raw: string }[]
  fileInfo: QuoteFileInfo[]
}

/**
 * 読んだファイル（名前と中身の文字）から単価を集める。
 * 見出しの行は「備考」か「JANコード」のある最初の行。卸業者の列は、見出しが名前と同じ・「名前 」「名前単価」で始まる列。
 * 物品は備考の品目ID（P-001）で、なければ JANコードで探す
 */
export function readQuoteTexts(s: AppState, files: readonly { name: string; text: string }[]): QuoteImport {
  const prices: QuoteImport["prices"] = {}
  const seen = new Set<string>()
  const unmatched: QuoteImport["unmatched"] = []
  const bad: QuoteImport["bad"] = []
  const fileInfo: QuoteFileInfo[] = []
  const byId = new Map(s.products.map((p) => [p.id, p]))
  for (const f of files) {
    const rows = parseCsv(f.text)
    const hi = rows.findIndex((r) => r.includes("備考") || r.includes("JANコード"))
    if (hi < 0) {
      fileInfo.push({ name: f.name, err: "見出し（JANコード・備考）が見つかりません" })
      continue
    }
    const head = rows[hi]
    const iNote = head.indexOf("備考")
    const iJan = head.indexOf("JANコード")
    const iName = head.indexOf("商品名")
    const cols = s.wholesalers
      .map((w) => [w.id, head.findIndex((h) => h === w.name || h.startsWith(`${w.name} `) || h.startsWith(`${w.name}単価`))] as const)
      .filter(([, i]) => i >= 0)
    if (!cols.length) {
      fileInfo.push({ name: f.name, err: "卸業者名の列が見つかりません" })
      continue
    }
    for (const [w] of cols) seen.add(w)
    let n = 0
    for (const r of rows.slice(hi + 1)) {
      if (!r.some((v) => v)) continue
      const id = (iNote >= 0 ? r[iNote] ?? "" : "").match(/P-\d+/)?.[0] ?? ""
      const jan = (iJan >= 0 ? r[iJan] ?? "" : "").replace(/\D/g, "")
      const p = (id && byId.get(id)) || (jan && s.products.find((x) => x.jan === jan)) || null
      if (!p) {
        unmatched.push({ file: f.name, name: iName >= 0 ? r[iName] ?? "" : "", id, jan })
        continue
      }
      n++
      const got = (prices[p.id] ??= {})
      for (const [w, i] of cols) {
        const v = toPrice(r[i])
        if (Number.isNaN(v)) {
          bad.push({ pid: p.id, name: p.name, wid: w, raw: r[i] ?? "" })
          continue
        }
        if (v != null) got[w] = v
        else if (!(w in got)) got[w] = null
      }
    }
    fileInfo.push({
      name: f.name,
      rows: n,
      whs: cols.map(([w]) => s.wholesalers.find((x) => x.id === w)?.name ?? w),
    })
  }
  return { prices, seenWh: [...seen], unmatched, bad, fileInfo }
}

export interface QuotePlanRow {
  product: Product
  /** 反映したあとの各社単価 */
  quote: Record<string, number>
  /** 発注先（取り込みでは変えない） */
  wh: string
  inFile: boolean
  /** 見積のあった卸の数 */
  nQ: number
  /** 最高値が最安値の3倍を超える（桁の間違いかもしれない） */
  odd: boolean
  /** 発注先より安い卸（いちばん安い1社。同じ額なら卸業者の並び順）。無ければ null */
  cheaper: { wh: string; price: number } | null
  oldPrice: number | null
  newPrice: number | null
  priceChanged: boolean
}

/**
 * 取り込んだ単価から、物品ごとの新しい単価を決める。
 * 発注先は変えない（卸ごとに扱うメーカーが決まっているため。変えるときは物品の編集で）。
 * ほかの卸のほうが安いときは、cheaper に入れて画面で知らせる。
 * 読んだ卸の列が空欄＝その卸は見積なし。読めなかった単価・その卸のファイルにない物品は前回のまま
 */
export function planQuote(s: AppState, imp: QuoteImport): QuotePlanRow[] {
  const order = s.wholesalers.filter((w) => w.active).map((w) => w.id)
  return s.products
    .filter((p) => p.active)
    .map((p) => {
      const got = imp.prices[p.id]
      const old = priceOf(p)
      if (!got)
        return {
          product: p,
          quote: p.quote ?? {},
          wh: p.wh,
          inFile: false,
          nQ: 0,
          odd: false,
          cheaper: null,
          oldPrice: old,
          newPrice: old,
          priceChanged: false,
        }
      const quote: Record<string, number> = { ...(p.quote ?? {}) }
      for (const w of imp.seenWh) {
        if (!(w in got)) continue
        const v = got[w]
        if (v != null) quote[w] = v
        else delete quote[w]
      }
      const vals = order.map((w) => quote[w]).filter((v): v is number => v != null)
      const newPrice = quote[p.wh] ?? null
      let cheaper: QuotePlanRow["cheaper"] = null
      for (const w of order) {
        const v = quote[w]
        if (newPrice != null && v != null && v < (cheaper?.price ?? newPrice)) cheaper = { wh: w, price: v }
      }
      return {
        product: p,
        quote,
        wh: p.wh,
        inFile: true,
        nQ: vals.length,
        odd: vals.length > 1 && Math.max(...vals) > Math.min(...vals) * 3,
        cheaper,
        oldPrice: old,
        newPrice,
        priceChanged: old != null && newPrice != null && old !== newPrice,
      }
    })
}
