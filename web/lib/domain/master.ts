// 物品・分類・卸業者・使う人・設定（マスタ）を直す計算（元のアプリの 管理 / saveProd / 見積の取り込み と同じ決まり）。
// 在庫の出入り（actions.ts）と同じく、AppState を書き換えずに新しい AppState を返す
import type { AppState, Category, Product, QuoteLogEntry, Role, Settings, User, Wholesaler } from "./types"

/** 物品の編集で入れる中身（ID・写真以外） */
export type ProductFields = Pick<
  Product,
  "name" | "spec" | "maker" | "jan" | "cat" | "wh" | "unit" | "quote" | "par" | "oqd" | "track" | "active" | "note"
>

/** 新しい物品の ID：いまある一番大きい番号の次（P-208 など、3けた） */
export function nextProductId(s: AppState): string {
  const max = Math.max(0, ...s.products.map((p) => Number.parseInt(p.id.replace(/\D/g, ""), 10) || 0))
  return `P-${String(max + 1).padStart(3, "0")}`
}

/** 品名を比べるときの形（全角・半角、空白、大文字小文字の違いを無くす） */
const nameKey = (s: string) => s.normalize("NFKC").replace(/\s+/g, "").toLowerCase()

/** 新しく足そうとしている物と同じ物が「使わない」にあるか（JAN か品名が同じ） */
export function findInactiveDuplicate(s: AppState, f: Pick<Product, "jan" | "name">): Product | null {
  return s.products.find((x) => !x.active && ((f.jan && x.jan === f.jan) || nameKey(x.name) === nameKey(f.name))) ?? null
}

/**
 * 物品を保存する。id が無ければ新しく足す（addedAt を付ける）。
 * photo は撮り直した写真（data URL）。null なら写真は今のまま
 */
export function saveProduct(
  s: AppState,
  r: { id: string | null; newId: string; fields: ProductFields; photo: string | null; now: string }
): AppState {
  if (r.id) {
    return {
      ...s,
      products: s.products.map((p) =>
        p.id === r.id ? { ...p, ...r.fields, img: r.photo ?? p.img } : p
      ),
    }
  }
  const p: Product = { id: r.newId, img: r.photo ?? "", addedAt: r.now, ...r.fields }
  return { ...s, products: [...s.products, p] }
}

/** 物品の一部だけを変える（使う・使わない、期限の対象 など） */
export function patchProducts(s: AppState, ids: readonly string[], patch: Partial<Pick<Product, "active" | "track">>): AppState {
  const set = new Set(ids)
  return { ...s, products: s.products.map((p) => (set.has(p.id) ? { ...p, ...patch } : p)) }
}

export function patchCategory(s: AppState, id: string, patch: Partial<Pick<Category, "name">>): AppState {
  return { ...s, categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) }
}

export function addCategory(s: AppState, id: string): AppState {
  const c: Category = { id, name: "新しい分類", hue: (s.categories.length * 47) % 360, sort: s.categories.length + 1 }
  return { ...s, categories: [...s.categories, c] }
}

export function patchWholesaler(s: AppState, id: string, patch: Partial<Pick<Wholesaler, "name" | "contact" | "active">>): AppState {
  return { ...s, wholesalers: s.wholesalers.map((w) => (w.id === id ? { ...w, ...patch } : w)) }
}

/** 卸業者の ID は W-004 のように、いまの数の次 */
export function addWholesaler(s: AppState): AppState {
  const id = `W-${String(s.wholesalers.length + 1).padStart(3, "0")}`
  return { ...s, wholesalers: [...s.wholesalers, { id, name: "新しい卸業者", contact: "", active: true }] }
}

export function patchUser(s: AppState, id: string, patch: Partial<Pick<User, "name" | "role" | "active" | "canOrder">>): AppState {
  return { ...s, users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }
}

export function addUser(s: AppState, id: string, role: Role = "staff"): AppState {
  return { ...s, users: [...s.users, { id, name: "新しい人", role, active: true }] }
}

export function patchSettings(s: AppState, patch: Partial<Settings>): AppState {
  return { ...s, settings: { ...s.settings, ...patch } }
}

/** 見積依頼データを出力した日時を残す（次の出力で「新規」を決める） */
export function markExported(s: AppState, target: string, at: string): AppState {
  return { ...s, lastExport: { ...s.lastExport, [target]: at } }
}

/** 取り込んだ見積を反映する：物品ごとの各社単価と発注先を入れ替え、取り込みの記録を残す */
export function applyQuote(
  s: AppState,
  r: { items: { pid: string; quote: Record<string, number>; wh: string }[]; log: QuoteLogEntry }
): AppState {
  const byId = new Map(r.items.map((x) => [x.pid, x]))
  return {
    ...s,
    products: s.products.map((p) => {
      const x = byId.get(p.id)
      return x ? { ...p, quote: x.quote, wh: x.wh } : p
    }),
    quoteName: r.log.name,
    quoteLog: [...(s.quoteLog ?? []), r.log],
  }
}
