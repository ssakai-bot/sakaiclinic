import { Home01Icon, MoreHorizontalCircle01Icon } from "@hugeicons/core-free-icons"

/** 画面の切り替え先。スマホは上の帯のメニュー（ドロップダウン）、タブレット・PC は左のサイドバーに同じ物を並べる */
export const NAV_ITEMS = [
  { href: "/", label: "ホーム", icon: Home01Icon },
  { href: "/more", label: "その他", icon: MoreHorizontalCircle01Icon },
] as const

/** いまの画面がどの項目の下にあるか（/more/stock は「その他」） */
export function isCurrentNav(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}
