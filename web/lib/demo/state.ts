// デザイン確認用の例のデータ。
// demo-state.json は、元のアプリ（index.html）の seed() をそのまま実行した結果（2026-12-05 時点）に、
// 元のアプリの関数（doReceive）で次の例を足したもの。元の seed には、これらの状態が無いため。
//   - P-005・P-008・P-010 を「期限を管理する物品」にして、あと5日・あと18日・期限切れ のロットで入荷
//   - 発注済みの1件（P-052）を 3箱 にして、1箱 だけ届いた（一部納品）
//   - 直近に納品済みになった発注を2件（P-001・P-011）
// さらに下（FAVORITES）で、お気に入りを3品入れておく（ホームの「お気に入り」の絞り込みを確かめるため）。
// 日時は作った時点からの相対値なので、日がたつと「あと○日」はずれていく。
// データの読み書き（localStorage → Supabase）は次の段階で、この形のまま差し替える。
import type { AppState, User } from "@/lib/domain/types"

import demoStateJson from "./demo-state.json"

/** 例のお気に入り */
const FAVORITES = new Set(["P-001", "P-005", "P-011"])

// JSON は status などが string と推論されるので、データの形（AppState）に合わせる
const seeded = demoStateJson as AppState
export const demoState: AppState = {
  ...seeded,
  products: seeded.products.map((p) => (FAVORITES.has(p.id) ? { ...p, fav: true } : p)),
}

/** 画面を確かめるときの「いま使っている人」（管理者の 堺） */
export const demoCurrentUserId = "u1"

export function demoCurrentUser(): User {
  return demoState.users.find((u) => u.id === demoCurrentUserId) ?? demoState.users[0]
}
