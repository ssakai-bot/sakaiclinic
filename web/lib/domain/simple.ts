// シンプル表示（元のアプリの isSimple と同じ決まり）。
// 「物品を選ぶ → 発注 → 発注中 → 入荷」だけにして、在庫の数・定数・使った・棚卸し・QR は隠す。
// 隠すだけで、データ（出入りの記録・定数）は消さない。管理 > 設定 で切り替える
import type { Settings } from "./types"

/** 項目が無い（undefined）ときもオン。false のときだけオフ */
export function isSimple(settings: Pick<Settings, "simple">): boolean {
  return settings.simple !== false
}
