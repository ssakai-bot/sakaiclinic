"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { UserIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import type { Role } from "@/lib/domain/types"

import { notYet } from "./not-yet"

export const ROLE_LABEL: Record<Role, string> = {
  staff: "現場看護師",
  buyer: "在庫担当",
  admin: "管理者",
}

/**
 * 画面上の帯。その画面の題（h1）と補足（ホームなら今日の日付）、いま使っている人（押すと切り替え）。
 * 題は画面ごとに違うので、レイアウトではなく各画面（AppPage）から渡す。
 */
export function AppHeader({
  title,
  subtitle,
  userName,
  role,
}: {
  title: string
  subtitle?: string
  userName: string
  role: Role
}) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex min-h-16 w-full max-w-lg items-center justify-between gap-2 px-4 py-2">
        <div className="flex min-w-0 flex-col">
          <h1 className="type-title truncate">{title}</h1>
          {subtitle ? <p className="type-caption truncate">{subtitle}</p> : null}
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
