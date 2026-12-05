"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Home01Icon, MoreHorizontalCircle01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

const ITEMS = [
  { href: "/", label: "ホーム", icon: Home01Icon },
  { href: "/more", label: "その他", icon: MoreHorizontalCircle01Icon },
] as const

/** いまの画面がどのタブの下にあるか（/more/stock は「その他」） */
function isCurrent(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * 画面下のタブ。在庫担当・管理者だけ（現場看護師はホーム1画面なので出さない）。
 * 指で押す物なので、PC でもタッチと同じ大きさ（高さ 56px）にする。
 */
export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="画面の切り替え"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-background/80"
    >
      <ul className="mx-auto grid h-14 w-full max-w-lg grid-cols-2">
        {ITEMS.map((item) => {
          const current = isCurrent(pathname, item.href)
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center gap-0.5 type-label outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset",
                  current ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {/* 選んでいるタブの上の線。色だけでなく線の有無でも分かるように */}
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-x-8 top-0 h-0.5 rounded-full bg-primary transition-opacity", current ? "opacity-100" : "opacity-0")}
                />
                <HugeiconsIcon icon={item.icon} strokeWidth={current ? 2.2 : 1.8} className="size-5" />
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
