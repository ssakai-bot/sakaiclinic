"use client"

import { cn } from "cn"

import { SidebarTrigger } from "@/components/ui/sidebar"

import { PAGE_WIDTH } from "./page-width"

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
    <header className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className={cn(PAGE_WIDTH, "flex min-h-16 items-center gap-2 py-2")}>
        {withSidebar ? (
          <SidebarTrigger aria-label="サイドバーを開く・閉じる" className="-ml-2 hidden md:inline-flex" />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* 題の上に小さく、どの医院の在庫か */}
          <p className="type-caption truncate">さいとう内科クリニック</p>
          <h1 className="type-title truncate">{title}</h1>
        </div>
        {actions ? <div className="-mr-2 flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
    </header>
  )
}
