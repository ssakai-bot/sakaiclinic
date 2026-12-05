// 履歴の画面に渡す形（元のアプリの histEntries / vHist と同じ中身）。
// 在庫の出入り（Move）は一度の操作（g）ごとに1行、発注は「発注」「発注依頼」「発注取り消し」をそれぞれ1行にして、新しい順に並べる
import { addDays, expiryLabel, monthDayJa, toYmd } from "@/lib/domain/dates"
import type { AppState, Move, Role } from "@/lib/domain/types"

import type { ProductTile } from "./home"
import { personName, visibleNote } from "./user-name"
import { productImageSrc } from "./product-image"

/** 行の種類（画面の札と同じ言葉。元のデータの名前は MoveType） */
export type HistoryKind = "使った" | "入荷" | "棚卸し" | "取り消し" | "発注依頼" | "発注" | "発注取り消し"

/** 種類で絞り込む札。"order" は発注に関わる3種類をまとめる */
export type HistoryKindFilter = "all" | "使った" | "入荷" | "棚卸し" | "取り消し" | "order"

/** 期間の札：今日・この7日・この30日・すべて */
export type HistoryPeriod = "1" | "7" | "30" | "all"

export interface HistoryEntry {
  /** 行の識別（React の key） */
  key: string
  kind: HistoryKind
  product: ProductTile
  /** 在庫の出入りは増えたら正・減ったら負。発注は注文した数（符号なし） */
  qty: number
  unit: string
  /** 在庫の出入り（符号付きで色を付ける）か、発注（数だけ） */
  isOrder: boolean
  /** "12月5日 14:30" */
  at: string
  iso: string
  /** 操作した人。システム（AppSheet）は null で名前を出さない */
  user: string | null
  /** 期限・取り消した元の操作・卸業者・メモ */
  detail: string
  /** 取り消された操作か */
  cancelled: boolean
  /** この人が「取り消し」できる操作なら、その操作の組（Move.g） */
  cancelGroup: string | null
}

const MOVE_KIND: Record<Move["type"], HistoryKind> = {
  使用: "使った",
  入荷: "入荷",
  棚卸し調整: "棚卸し",
  取り消し: "取り消し",
}

const timeFormat = new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" })
const dateTime = (iso: string) => `${monthDayJa(iso)} ${timeFormat.format(new Date(iso))}`

/** 新しい順に何件まで出すか（元のアプリと同じ） */
export const HISTORY_LIMIT = 200

export function buildHistory(s: AppState, me: { id: string; role: Role }): HistoryEntry[] {
  const productOf = new Map(s.products.map((p) => [p.id, p]))
  const lotExp = new Map(s.lots.map((l) => [l.id, l.exp]))
  const moveOf = new Map(s.moves.map((m) => [m.id, m]))
  const cancelledIds = new Set(s.moves.map((m) => m.cancelsId).filter((id): id is string => id != null))
  const whName = (id: string) => s.wholesalers.find((w) => w.id === id)?.name ?? "未設定"
  const tile = (pid: string): ProductTile | null => {
    const p = productOf.get(pid)
    return p ? { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low: false } : null
  }
  const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" ・ ")

  const out: HistoryEntry[] = []

  // 在庫の出入りは一度の操作（g）ごとにまとめる
  const groups = new Map<string, Move[]>()
  for (const m of s.moves) groups.set(m.g, [...(groups.get(m.g) ?? []), m])
  for (const [g, ms] of groups) {
    const m = ms[0]
    const product = tile(m.pid)
    const p = productOf.get(m.pid)
    if (!product || !p) continue
    const kind = MOVE_KIND[m.type]
    let detail = ""
    const exps = [...new Set(ms.map((x) => lotExp.get(x.lotId)).filter((e): e is string => !!e))]
    if (exps.length) detail = `期限 ${exps.map(expiryLabel).join("・")}`
    if (m.type === "取り消し") {
      const orig = m.cancelsId ? moveOf.get(m.cancelsId) : undefined
      if (orig) detail = `${dateTime(orig.at)} の「${MOVE_KIND[orig.type]}」を取り消し`
    }
    detail = join(detail, visibleNote(m.note))
    const cancelled = m.type !== "取り消し" && ms.every((x) => cancelledIds.has(x.id))
    // 取り消せるのは、取り消しの記録でない・まだ取り消していない・自分の操作（管理者はだれの操作でも）
    const canCancel = m.type !== "取り消し" && !cancelled && (m.user === me.id || me.role === "admin")
    out.push({
      key: g,
      kind,
      product,
      qty: ms.reduce((sum, x) => sum + x.qty, 0),
      unit: p.unit,
      isOrder: false,
      at: dateTime(m.at),
      iso: m.at,
      user: personName(s, m.user),
      detail,
      cancelled,
      cancelGroup: canCancel ? g : null,
    })
  }

  // 発注（取り消しは「この発注を取り消す」で行うので、ここでは取り消しボタンを出さない）
  for (const o of s.orders) {
    const product = tile(o.pid)
    const p = productOf.get(o.pid)
    if (!product || !p) continue
    const w = whName(o.wid)
    const row = (kind: HistoryKind, iso: string, user: string, detail: string): HistoryEntry => ({
      key: `${o.id}-${kind}`,
      kind,
      product,
      qty: o.qty,
      unit: p.unit,
      isOrder: true,
      at: dateTime(iso),
      iso,
      user: personName(s, user),
      detail,
      cancelled: false,
      cancelGroup: null,
    })
    // 依頼の段階があったころの注文だけ「発注依頼」も残す
    if (o.reqAt && o.reqAt !== o.ordAt) out.push(row("発注依頼", o.reqAt, o.reqBy, join(w, visibleNote(o.note))))
    if (o.ordAt) out.push(row("発注", o.ordAt, o.ordBy, join(w, o.reqAt === o.ordAt ? visibleNote(o.note) : "")))
    if (o.canAt) out.push(row("発注取り消し", o.canAt, o.canBy ?? "", w))
  }

  return out.sort((a, b) => b.iso.localeCompare(a.iso))
}

const ORDER_KINDS: readonly HistoryKind[] = ["発注依頼", "発注", "発注取り消し"]

/** 種類・期間・文字（品名・人の名前）で絞り込む。now は期間の「今日」の基準 */
export function filterHistory(
  rows: readonly HistoryEntry[],
  f: { kind: HistoryKindFilter; period: HistoryPeriod; query: string },
  now: Date
): HistoryEntry[] {
  const q = f.query.trim().toLowerCase()
  const since = f.period === "all" ? null : addDays(toYmd(now), -(Number(f.period) - 1))
  return rows.filter(
    (e) =>
      (f.kind === "all" || (f.kind === "order" ? ORDER_KINDS.includes(e.kind) : e.kind === f.kind)) &&
      (since === null || toYmd(new Date(e.iso)) >= since) &&
      (!q || `${e.product.name} ${e.user ?? ""}`.toLowerCase().includes(q))
  )
}
