"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Home01Icon, Menu01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { Role } from "@/lib/domain/types"

import { allowedFor, MORE_MENU } from "./more-menu"
import { notYet } from "./not-yet"
import { PAGE_WIDTH } from "./page-width"

/**
 * スマホだけのメニューボタン（右端）。押すとボタンの下に小さな一覧（ドロップダウン）が出る。
 * 中身：ホーム ＋「その他」の中身（その人が使える物だけ）。「その他」という入口は挟まない
 */
function MobileMenuButton({ role }: { role: Role }) {
  const pathname = usePathname()
  const onHome = pathname === "/"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="メニューを開く">
          <HugeiconsIcon icon={Menu01Icon} strokeWidth={2} className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuItem asChild className={cn(onHome && "font-bold text-primary")}>
            <Link href="/" aria-current={onHome ? "page" : undefined}>
              <HugeiconsIcon icon={Home01Icon} strokeWidth={onHome ? 2.2 : 1.8} />
              ホーム
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {MORE_MENU.filter((m) => allowedFor(m.who, role)).map((m) => (
            <DropdownMenuItem key={m.key} onSelect={() => notYet(m.title)}>
              <HugeiconsIcon icon={m.icon} strokeWidth={1.8} />
              {m.title}
            </DropdownMenuItem>
          ))}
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
  role,
}: {
  title: string
  /** 右端に置くボタン（例：ホームの検索ボタン） */
  actions?: React.ReactNode
  /** 左のサイドバーがある人か。あれば、タブレット・PC で開け閉めのボタンを出す */
  withSidebar: boolean
  /** 使う人の役割。スマホのメニューに出す「その他」の項目を絞る */
  role: Role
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
            {withSidebar ? <MobileMenuButton role={role} /> : null}
          </div>
        ) : null}
      </div>
    </header>
  )
}
