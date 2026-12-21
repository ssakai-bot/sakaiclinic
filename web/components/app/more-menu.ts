// 「その他」のメニュー。その他の画面と、スマホの上の帯のメニュー（AppHeader）で同じ物を使う
import {
  Clock01Icon,
  DeliveryTruck01Icon,
  Download04Icon,
  Invoice01Icon,
  QrCodeIcon,
  RefreshIcon,
  Settings01Icon,
  TaskDone01Icon,
  Upload04Icon,
  Logout01Icon,
  UserSwitchIcon,
} from "@hugeicons/core-free-icons"

import type { Role } from "@/lib/domain/types"
import { LOGIN_ENABLED } from "@/lib/supabase/config"

export type Who = "all" | "stock" | "admin"

// 元のアプリの「その他」と同じ並び。who：使える人（stock＝在庫担当・管理者）
export const MORE_MENU: {
  key: string
  title: string
  description: string
  icon: typeof Clock01Icon
  who: Who
  /** 画面がある項目はその道（押すとそこへ移る。メニューでは今の画面を太字にする） */
  href?: string
  /** シンプル表示（管理 > 設定）では出さない項目（在庫の数を扱う棚卸し・使ったを登録する QR） */
  hideInSimple?: boolean
}[] = [
  {
    key: "stock",
    title: "棚卸し",
    description: "数えた数を入れて、アプリの数を直します",
    icon: TaskDone01Icon,
    who: "stock",
    href: "/stocktake",
    hideInSimple: true,
  },
  {
    key: "note",
    title: "伝票で入荷を登録",
    description: "伝票の写真から、届いた物品と使用期限を読み取って登録します",
    icon: Invoice01Icon,
    who: "stock",
    href: "/receive-note",
  },
  {
    key: "bywh",
    title: "卸ごとの商品",
    description: "卸ごとに、どのメーカーの何を買っているかを一覧で見ます（発注先リスト）",
    icon: DeliveryTruck01Icon,
    who: "all",
    href: "/by-wholesaler",
  },
  {
    key: "hist",
    title: "履歴",
    description: "いつ・誰が・何を・いくつ",
    icon: Clock01Icon,
    who: "all",
    href: "/history",
  },
  {
    key: "qr",
    title: "QRラベルの印刷",
    description: "物品ごとのQR（スマホで読むと「使った」を登録）を印刷します",
    icon: QrCodeIcon,
    who: "stock",
    href: "/qr",
    hideInSimple: true,
  },
  {
    key: "export",
    title: "見積依頼データの出力",
    description: "使っている物品の一覧を、卸業者に渡すCSVにします",
    icon: Download04Icon,
    who: "admin",
    href: "/export",
  },
  {
    key: "import",
    title: "見積の取り込み",
    description:
      "卸業者から返ってきたCSVを読み、単価と発注先（最安）を更新します",
    icon: Upload04Icon,
    who: "admin",
    href: "/import",
  },
  {
    key: "admin",
    title: "管理",
    description: "物品・分類・卸業者・使う人の追加と編集",
    icon: Settings01Icon,
    who: "admin",
    href: "/admin",
  },
  {
    key: "user",
    title: "使う人の切り替え（試作用）",
    description: "本番ではログインした人になります",
    icon: UserSwitchIcon,
    who: "all",
  },
  {
    key: "logout",
    title: "ログアウト",
    description: "別の人が使うときは、ログアウトしてください",
    icon: Logout01Icon,
    who: "all",
  },
  {
    key: "reset",
    title: "例のデータに戻す",
    description: "この端末で登録した内容を消して、最初の状態に戻します",
    icon: RefreshIcon,
    who: "admin",
  },
]

/**
 * 上の帯のメニュー・その他の画面に出す項目。シンプル表示で隠す物は除く。
 * 現場看護師のメニューは「履歴」と、ログアウト（か、使う人の切り替え）だけ
 */
export function menuItemsFor(role: Role, simple: boolean, forNurseMenu = false) {
  return MORE_MENU.filter(
    (m) =>
      // ログインを使うときは「使う人の切り替え」の代わりに「ログアウト」を出す
      m.key !== (LOGIN_ENABLED ? "user" : "logout") &&
      // みんなで使うデータは、例のデータに戻せない
      !(LOGIN_ENABLED && m.key === "reset") &&
      // みんなで使うデータは、例のデータに戻せない
      !(LOGIN_ENABLED && m.key === "reset") &&
      !(simple && m.hideInSimple) &&
      (!forNurseMenu || role !== "staff" || m.key === "hist" || m.key === "user" || m.key === "logout")
  )
}

export function allowedFor(who: Who, role: Role) {
  if (who === "all") return true
  if (who === "stock") return role === "buyer" || role === "admin"
  return role === "admin"
}
