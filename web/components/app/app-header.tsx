"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Menu01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"

import { isCurrentNav, NAV_ITEMS } from "./nav-items"
import { PAGE_WIDTH } from "./page-width"

/**
 * スマホだけのメニューボタン（右端）。押すとボタンの下に小さな一覧（ドロップダウン）が出る。
 * 画面全体を覆う板にはしない（行き先が2つだけなので）
 */
function MobileMenuButton() {
  const pathname = usePathname()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="メニューを開く">
          <HugeiconsIcon icon={Menu01Icon} strokeWidth={2} className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuGroup>
          {NAV_ITEMS.map((item) => {
            const current = isCurrentNav(pathname, item.href)
            return (
              <DropdownMenuItem key={item.href} asChild className={cn(current && "font-bold text-primary")}>
                <Link href={item.href} aria-current={current ? "page" : undefined}>
                  <HugeiconsIcon icon={item.icon} strokeWidth={current ? 2.2 : 1.8} />
                  {item.label}
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * 画面上の帯。医院の名前（小さく）とその画面の題（h1）、右に画面ごとのボタン（actions）。
 * 題とボタンは画面ごとに違うので、レイアウトではなく各画面（AppPage）から渡す。
 * 使う人の切り替えは「その他」のメニューから（帯には名前を出さない）。
 */
export function AppHeader({
  title,
  actions,
  withSidebar,
}: {
  title: string
  /** 右端に置くボタン（例：ホームの検索ボタン） */
  actions?: React.ReactNode
  /** 左のサイドバーがある人か。あれば、タブレット・PC で開け閉めのボタンを出す */
  withSidebar: boolean
}) {
  return (
    <header className="sticky top-0 z-30 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className={cn(PAGE_WIDTH, "flex min-h-16 items-center gap-2 py-2")}>
        {withSidebar ? (
          <SidebarTrigger aria-label="サイドバーを開く・閉じる" className="-ml-2 hidden md:inline-flex" />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* 題の上に小さく、どの医院の在庫か */}
          <p className="type-caption truncate">さいとう内科クリニック</p>
          <h1 className="type-title truncate">{title}</h1>
        </div>
        {/* 右端：画面ごとのボタン、スマホはその右にメニューボタン */}
        {actions || withSidebar ? (
          <div className="-mr-2 flex shrink-0 items-center gap-1">
            {actions}
            {withSidebar ? <MobileMenuButton /> : null}
          </div>
        ) : null}
      </div>
    </header>
  )
}
