"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Home01Icon, Menu01Icon, UserSwitchIcon } from "@hugeicons/core-free-icons"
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
import type { Role } from "@/lib/domain/types"

import { allowedFor, MORE_MENU } from "./more-menu"
import { PAGE_WIDTH } from "./page-width"
import { useSheets } from "./sheets/sheets-context"
import { useMoreAction } from "./use-more-action"

/**
 * メニューボタン（右端、どの幅でも）。押すとボタンの下に小さな一覧（ドロップダウン）が出る。
 * 中身：ホーム ＋「その他」の中身（その人が使える物だけ）。「その他」という入口は挟まない
 */
function MenuButton({ role }: { role: Role }) {
  const pathname = usePathname()
  const onHome = pathname === "/"
  const run = useMoreAction()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* タブレット・PC では題から離れて右端にぽつんと立つので、外枠を付けてボタンだと分かるようにする
            （白い背景で見える濃さの ring の色。スマホは題のすぐ横なので枠なし） */}
        <Button variant="ghost" size="icon-lg" aria-label="メニューを開く" className="md:border-ring">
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
            <DropdownMenuItem
              key={m.key}
              onSelect={() => run(m)}
              aria-current={m.href && pathname === m.href ? "page" : undefined}
              className={cn(m.href && pathname === m.href && "font-bold text-primary")}
            >
              <HugeiconsIcon icon={m.icon} strokeWidth={m.href && pathname === m.href ? 2.2 : 1.8} />
              {m.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * 現場看護師（画面を切り替えるメニューがない人）だけに出す、使う人の切り替えのボタン（試作用）。
 * これがないと、看護師に切り替えたあと戻れない。本番（ログイン）では消す
 */
function UserSwitchButton() {
  const { openUsers } = useSheets()
  return (
    <Button variant="ghost" size="icon-lg" aria-label="使う人の切り替え（試作用）" onClick={openUsers}>
      <HugeiconsIcon icon={UserSwitchIcon} strokeWidth={2} className="size-6" />
    </Button>
  )
}

/**
 * 画面上の帯。医院の名前（小さく）とその画面の題（h1）、右に画面ごとのボタン（actions）。
 * 題とボタンは画面ごとに違うので、レイアウトではなく各画面（AppPage）から渡す。
 * 使う人の切り替えは「その他」のメニューから（帯には名前を出さない）。メニューのない現場看護師だけ、帯の右端にボタン。
 */
export function AppHeader({
  title,
  actions,
  hasMenu,
  role,
}: {
  title: string
  /** 右端に置くボタン（例：ホームの検索ボタン） */
  actions?: React.ReactNode
  /** 画面を切り替えるメニューがある人か（在庫担当・管理者）。ない人（現場看護師）は使う人の切り替えボタン */
  hasMenu: boolean
  /** 使う人の役割。スマホのメニューに出す「その他」の項目を絞る */
  role: Role
}) {
  return (
    <header className="sticky top-0 z-30 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className={cn(PAGE_WIDTH, "flex min-h-16 items-center gap-2 py-2")}>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* 題の上に小さく、どの医院の在庫か */}
          <p className="type-caption truncate">さいとう内科クリニック</p>
          <h1 className="type-title truncate">{title}</h1>
        </div>
        {/* 右端：画面ごとのボタン、その右にメニューボタン（現場看護師は使う人の切り替え） */}
        {/* スマホは枠なしのアイコンの余白ぶん右へ寄せる。枠の付くタブレット・PC は本文の右端にそろえる */}
        <div className="-mr-2 flex shrink-0 items-center gap-1 md:mr-0">
          {actions}
          {hasMenu ? <MenuButton role={role} /> : <UserSwitchButton />}
        </div>
      </div>
    </header>
  )
}
