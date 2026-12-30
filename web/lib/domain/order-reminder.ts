// 発注忘れのお知らせの決まり（D29）。締め切りより前にカゴへ入れた物が、
// 締め切りを過ぎてもカゴに残っていれば知らせる。計算だけで、画面とは関係ない
import type { AppState, CartItem } from "./types"

/** お知らせを出す締め切り（この端末の時刻）。早い順 */
export const ORDER_DEADLINES = [
  { hour: 11, minute: 30 },
  { hour: 16, minute: 0 },
] as const

/** now までで、いちばん新しい締め切り。今日の最初の締め切りより前なら、前の日の最後の締め切り */
export function lastDeadline(now: Date): Date {
  const at = (days: number, t: (typeof ORDER_DEADLINES)[number]) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, t.hour, t.minute)
  const passed = ORDER_DEADLINES.map((t) => at(0, t)).filter((d) => d <= now)
  return passed[passed.length - 1] ?? at(-1, ORDER_DEADLINES[ORDER_DEADLINES.length - 1])
}

/**
 * 締め切りを過ぎてもカゴに残っている物。締め切りのあとに入れた物は、次の回の分なので含めない。
 * 同じ物を足すとカゴの時刻が新しくなるので、その物は次の締め切りで知らせる
 */
export function overdueCart(s: AppState, now: Date): CartItem[] {
  const deadline = lastDeadline(now).getTime()
  const known = new Set(s.products.map((p) => p.id))
  return (s.cart ?? []).filter((c) => known.has(c.pid) && Date.parse(c.at) < deadline)
}
