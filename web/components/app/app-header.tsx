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

/** 画面上の帯。アプリ名と、いま使っている人（押すと切り替え） */
export function AppHeader({ userName, role }: { userName: string; role: Role }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-14 w-full max-w-lg items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 flex-col">
          <span className="type-section truncate">在庫管理</span>
          <span className="type-caption truncate">さいとう内科クリニック</span>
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
