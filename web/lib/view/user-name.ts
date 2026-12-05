import type { AppState } from "@/lib/domain/types"

/**
 * 画面に出す「使う人」の名前。
 * 引き継ぎ用の仮の使う人（AppSheet。system）が記録した物は、人の名前ではないので null を返し、画面では名前ごと出さない。
 * 見つからない人は「不明」
 */
export function personName(s: AppState, id: string): string | null {
  const u = s.users.find((x) => x.id === id)
  if (!u) return "不明"
  return u.system ? null : u.name
}
