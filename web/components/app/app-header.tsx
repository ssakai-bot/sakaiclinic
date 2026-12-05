"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { UserIcon } from "@hugeicons/core-free-icons"

import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { Role } from "@/lib/domain/types"

import { notYet } from "./not-yet"
import { PAGE_WIDTH } from "./page-width"

export const ROLE_LABEL: Record<Role, string> = {
  staff: "現場看護師",
  buyer: "在庫担当",
  admin: "管理者",
}

/**
 * 画面上の帯。医院の名前（小さく）とその画面の題（h1）、いま使っている人（押すと切り替え）。
 * 題は画面ごとに違うので、レイアウトではなく各画面（AppPage）から渡す。
 */
export function AppHeader({
  title,
  userName,
  role,
  withSidebar,
}: {
  title: string
  userName: string
  role: Role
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
        <Button
          variant="ghost"
          aria-label={`使う人：${userName}（${ROLE_LABEL[role]}）。押すと切り替え`}
          onClick={() => notYet("使う人の切り替え")}
        >
          <HugeiconsIcon icon={UserIcon} strokeWidth={2} data-icon="inline-start" />
          {userName}
          <span className="text-muted-foreground">{ROLE_LABEL[role]}</span>
        </Button>
      </div>
    </header>
  )
}
