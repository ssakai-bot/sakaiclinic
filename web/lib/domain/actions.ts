// 在庫を動かす操作（元のアプリの doUse / cancelGroup / syncOrder と同じ決まり）。
// どれも AppState を書き換えず、新しい AppState を返す（React の state にそのまま渡せるように）。
// データの置き場所（いまは画面のメモリ、のちに localStorage → Supabase）とは関係なく、ここは計算だけ
import { totals } from "./stock"
import type { AppState, CartItem, Lot, Move, Order } from "./types"

/** 操作した人・時刻・新しい ID の作り方。呼ぶ側（ストア）が用意する */
export interface ActionContext {
  userId: string
  /** ISO の日時 */
  now: string
  newId: (prefix: string) => string
}

/** お気に入りに入れる・外す（在庫は動かさないので、記録や取り消しは無い） */
export function toggleFavorite(s: AppState, pid: string): AppState {
  return { ...s, products: s.products.map((p) => (p.id === pid ? { ...p, fav: !p.fav } : p)) }
}

/** 使用期限の近い順（期限なしは最後） */
export function byExpiry(a: Lot, b: Lot): number {
  return Number(a.exp === null) - Number(b.exp === null) || (a.exp ?? "").localeCompare(b.exp ?? "")
}

function makeMove(ctx: ActionContext, m: Pick<Move, "pid" | "lotId" | "type" | "qty" | "g"> & Partial<Move>): Move {
  return {
    id: ctx.newId("M"),
    at: ctx.now,
    user: ctx.userId,
    note: "",
    orderId: null,
    cancelsId: null,
    ...m,
  }
}

/**
 * 使った分を記録する。使用期限の近いロットから順に減らす。
 * 在庫より多く使ったとき（棚の数とアプリの数がずれている）は、残りを最初のロットからマイナスにして記録する
 * （止めずに登録し、あとで棚卸しで直す）。
 * group は取り消しの単位。呼ぶ側で先に決めて渡す（トーストの「取り消す」で使うため）
 */
export function recordUse(s: AppState, pid: string, n: number, group: string, ctx: ActionContext): AppState {
  const { byLot } = totals(s.moves)
  const lots = s.lots.filter((l) => l.pid === pid).sort(byExpiry)
  const added: Move[] = []
  let rest = n
  for (const l of lots) {
    const have = byLot.get(l.id) ?? 0
    if (have <= 0 || rest <= 0) continue
    const take = Math.min(have, rest)
    added.push(makeMove(ctx, { pid, lotId: l.id, type: "使用", qty: -take, g: group }))
    rest -= take
  }
  let nextLots = s.lots
  if (rest > 0) {
    let lot = lots[0]
    if (!lot) {
      lot = { id: ctx.newId("L"), pid, exp: null }
      nextLots = [...s.lots, lot]
    }
    added.push(makeMove(ctx, { pid, lotId: lot.id, type: "使用", qty: -rest, g: group }))
  }
  return { ...s, lots: nextLots, moves: [...s.moves, ...added] }
}

/**
 * 届いた分を記録する（元のアプリの doReceive）。同じ物品・同じ使用期限のロットに足す（なければ作る）。
 * 期限を管理しない物品は期限なしのロットにまとめる。
 * 発注から届いたとき（orderId あり）は、その発注の届いた数を増やし、状態を決め直す（全部届けば納品済み）
 */
export function recordReceive(
  s: AppState,
  r: { pid: string; n: number; exp: string | null; orderId: string | null; group: string },
  ctx: ActionContext
): AppState {
  const p = s.products.find((x) => x.id === r.pid)
  if (!p) return s
  const exp = p.track ? r.exp : null
  let lot = s.lots.find((l) => l.pid === r.pid && l.exp === exp)
  let lots = s.lots
  if (!lot) {
    lot = { id: ctx.newId("L"), pid: r.pid, exp }
    lots = [...s.lots, lot]
  }
  const move = makeMove(ctx, { pid: r.pid, lotId: lot.id, type: "入荷", qty: r.n, orderId: r.orderId, g: r.group })
  const orders = r.orderId
    ? s.orders.map((o) => (o.id === r.orderId ? syncOrder({ ...o, rec: o.rec + r.n }, ctx.now) : o))
    : s.orders
  return { ...s, lots, orders, moves: [...s.moves, move] }
}

/**
 * 使用期限の登録で直す内容（元のアプリの expSave）。1件ずつ「棚卸し調整」になる。
 * lotId があればそのロットの数を増減、なければ exp のロット（なければ作る）に足す
 */
export interface ExpiryOp {
  lotId: string | null
  exp: string | null
  qty: number
}

/**
 * 使用期限のシートで入れた値 → 直す内容。
 * 期限の日付を変えたロットは「元のロットから全部引いて、新しい期限のロットに入れ直す」。
 * 数だけ変えたロットは差の分だけ増減。数が空なら元の数のまま。追加の分は数が1以上のときだけ
 */
export function expiryOps(
  rows: { lotId: string; exp: string | null; qty: number; newExp: string | null; newQty: number | null }[],
  add: { exp: string | null; qty: number } | null
): ExpiryOp[] {
  const ops: ExpiryOp[] = []
  for (const r of rows) {
    const nq = r.newQty ?? r.qty
    if (r.newExp !== r.exp) {
      ops.push({ lotId: r.lotId, exp: r.exp, qty: -r.qty })
      ops.push({ lotId: null, exp: r.newExp, qty: nq })
    } else if (nq !== r.qty) {
      ops.push({ lotId: r.lotId, exp: r.exp, qty: nq - r.qty })
    }
  }
  if (add && add.qty > 0) ops.push({ lotId: null, exp: add.exp, qty: add.qty })
  return ops.filter((o) => o.qty !== 0)
}

/** 直す内容を「棚卸し調整」（メモ：期限の登録）として記録する。group は取り消しの単位 */
export function recordExpiryOps(s: AppState, pid: string, ops: ExpiryOp[], group: string, ctx: ActionContext): AppState {
  let lots = s.lots
  const added: Move[] = []
  for (const op of ops) {
    let lotId = op.lotId
    if (!lotId) {
      const found = lots.find((l) => l.pid === pid && l.exp === op.exp)
      if (found) lotId = found.id
      else {
        const lot: Lot = { id: ctx.newId("L"), pid, exp: op.exp }
        lots = [...lots, lot]
        lotId = lot.id
      }
    }
    added.push(makeMove(ctx, { pid, lotId, type: "棚卸し調整", qty: op.qty, g: group, note: "期限の登録" }))
  }
  return { ...s, lots, moves: [...s.moves, ...added] }
}

/** 届いた数に合わせて、発注の状態（発注済み・一部納品・納品済み）を決め直す */
export function syncOrder(o: Order, at: string | null = null): Order {
  if (o.status === "取り消し") return o
  if (o.rec >= o.qty) return { ...o, status: "納品済み", doneAt: at ?? new Date().toISOString() }
  return { ...o, status: o.rec > 0 ? "一部納品" : "発注済み", doneAt: null }
}

/**
 * 一度の操作（group）を取り消す。記録は消さずに、逆の数の「取り消し」を積む。
 * 入荷を取り消したときは、発注の届いた数も戻す
 */
export function cancelGroup(s: AppState, group: string, ctx: ActionContext): AppState {
  const alreadyCancelled = new Set(s.moves.map((m) => m.cancelsId).filter((id): id is string => id != null))
  const targets = s.moves.filter((m) => m.g === group && m.type !== "取り消し" && !alreadyCancelled.has(m.id))
  if (!targets.length) return s
  const cancelGroupId = ctx.newId("G")
  const added = targets.map((m) =>
    makeMove(ctx, {
      pid: m.pid,
      lotId: m.lotId,
      type: "取り消し",
      qty: -m.qty,
      cancelsId: m.id,
      orderId: m.orderId,
      g: cancelGroupId,
    })
  )
  let orders = s.orders
  for (const m of targets) {
    if (m.type !== "入荷" || !m.orderId) continue
    orders = orders.map((o) => (o.id === m.orderId ? syncOrder({ ...o, rec: o.rec - m.qty }) : o))
  }
  return { ...s, moves: [...s.moves, ...added], orders }
}

/** 発注を記録する（元のアプリでは「依頼」と「発注」を分けず、記録した時点で発注済み）。id は呼ぶ側で決める */
export function createOrder(
  s: AppState,
  o: { id: string; pid: string; wid: string; qty: number; note: string },
  ctx: ActionContext
): AppState {
  const order: Order = {
    id: o.id,
    pid: o.pid,
    wid: o.wid,
    qty: o.qty,
    status: "発注済み",
    rec: 0,
    reqBy: ctx.userId,
    reqAt: ctx.now,
    ordBy: ctx.userId,
    ordAt: ctx.now,
    note: o.note,
  }
  return { ...s, orders: [...s.orders, order] }
}

/**
 * カゴに入れる。同じ物品がもうカゴにあれば、数を足す（卸業者は新しい入力に、メモは空でなければ新しい入力にする）。
 * qty が負なら、カゴから引く（「取り消す」で使う）。0 以下になれば、カゴから外す
 */
export function addToCart(
  s: AppState,
  o: { pid: string; wid: string; qty: number; note: string },
  ctx: ActionContext
): AppState {
  const cart = s.cart ?? []
  const old = cart.find((c) => c.pid === o.pid)
  const qty = (old?.qty ?? 0) + o.qty
  if (qty <= 0) return { ...s, cart: cart.filter((c) => c.pid !== o.pid) }
  // 引くとき（取り消し）は、最後に入れた人・卸業者・メモを変えない
  const item: CartItem =
    o.qty < 0 && old
      ? { ...old, qty }
      : { pid: o.pid, wid: o.wid, qty, note: o.note || old?.note || "", by: ctx.userId, at: ctx.now }
  return { ...s, cart: old ? cart.map((c) => (c.pid === o.pid ? item : c)) : [...cart, item] }
}

/** カゴの中の数・卸業者・メモを直す（最後に入れた人は変えない） */
export function editCartItem(
  s: AppState,
  pid: string,
  fields: Partial<Pick<CartItem, "wid" | "qty" | "note">>
): AppState {
  return { ...s, cart: (s.cart ?? []).map((c) => (c.pid === pid ? { ...c, ...fields } : c)) }
}

/** カゴから外す */
export function removeFromCart(s: AppState, pid: string): AppState {
  return { ...s, cart: (s.cart ?? []).filter((c) => c.pid !== pid) }
}

/**
 * カゴの中身を発注にする（午前・午後の発注）。pids の物品（カゴにあるもの）を、
 * 「依頼した人＝カゴに入れた人、発注した人＝ctx.userId」の発注済みにして、カゴから外す
 */
export function placeCart(s: AppState, pids: readonly string[], ctx: ActionContext): AppState {
  const chosen = new Set(pids)
  const items = (s.cart ?? []).filter((c) => chosen.has(c.pid))
  if (!items.length) return s
  const orders: Order[] = items.map((c) => ({
    id: ctx.newId("O"),
    pid: c.pid,
    wid: c.wid,
    qty: c.qty,
    status: "発注済み",
    rec: 0,
    reqBy: c.by,
    reqAt: c.at,
    ordBy: ctx.userId,
    ordAt: ctx.now,
    note: c.note,
  }))
  return { ...s, orders: [...s.orders, ...orders], cart: (s.cart ?? []).filter((c) => !chosen.has(c.pid)) }
}

/** 発注を取り消す（記録は残し、状態を「取り消し」にする） */
export function cancelOrder(s: AppState, orderId: string, ctx: ActionContext): AppState {
  return {
    ...s,
    orders: s.orders.map((o) =>
      o.id === orderId ? { ...o, status: "取り消し", canBy: ctx.userId, canAt: ctx.now } : o
    ),
  }
}

/** 発注する数の最初の値：定数まで足りない分（少なくとも1）。定数がなければ、通常の発注数（なければ1） */
export function defaultOrderQty(par: number | null, usualQty: number | null, stock: number, simple = false): number {
  // シンプル表示は在庫の数を見ないので、いつもの発注数（元のアプリの reqDefault と同じ）
  return !simple && par != null ? Math.max(1, Math.ceil(par - stock)) : (usualQty ?? 1)
}

/**
 * 期限間近の物を使い切った（ホームの期限間近の「なくなった」）。その期限のロットの残りを0にする
 * （元のアプリの expDone。「棚卸し調整」として記録するので、取り消せる）。残りが0以下なら何もしない
 */
export function recordUsedUp(s: AppState, lotId: string, group: string, ctx: ActionContext): AppState {
  const lot = s.lots.find((l) => l.id === lotId)
  const left = totals(s.moves).byLot.get(lotId) ?? 0
  if (!lot || left <= 0) return s
  const move = makeMove(ctx, { pid: lot.pid, lotId, type: "棚卸し調整", qty: -left, g: group, note: "使い切り（期限）" })
  return { ...s, moves: [...s.moves, move] }
}

/** 棚卸しで見つかったずれ（元のアプリの stChanges の1件） */
export interface StocktakeChange {
  pid: string
  /** 今あるロットのずれ。新しく見つかった期限の分は null */
  lotId: string | null
  /** 新しく見つかった期限（lotId が null のとき。期限不明は null） */
  exp: string | null
  /** 増えたら正 */
  diff: number
}

/**
 * 棚卸しを確定する：ずれた分を「棚卸し調整」として記録する。
 * 取り消しの単位（group）は物品ごと（履歴で物品ごとに1行・物品ごとに取り消せる）。groupOf は呼ぶ側が作る
 */
export function recordStocktake(
  s: AppState,
  changes: readonly StocktakeChange[],
  groupOf: (pid: string) => string,
  ctx: ActionContext
): AppState {
  let lots = s.lots
  const added: Move[] = []
  for (const c of changes) {
    if (!c.diff) continue
    let lotId = c.lotId
    if (!lotId) {
      const found = lots.find((l) => l.pid === c.pid && l.exp === c.exp)
      if (found) lotId = found.id
      else {
        const lot: Lot = { id: ctx.newId("L"), pid: c.pid, exp: c.exp }
        lots = [...lots, lot]
        lotId = lot.id
      }
    }
    added.push(makeMove(ctx, { pid: c.pid, lotId, type: "棚卸し調整", qty: c.diff, g: groupOf(c.pid) }))
  }
  return { ...s, lots, moves: [...s.moves, ...added] }
}
