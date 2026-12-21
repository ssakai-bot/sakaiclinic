"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Home01Icon, Menu01Icon, ShoppingCart01Icon, StarIcon } from "@hugeicons/core-free-icons"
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
import { useSimple, useStore } from "@/lib/store/store"

import { allowedFor, menuItemsFor } from "./more-menu"
import { useSheets } from "./sheets/sheets-context"
import { PAGE_WIDTH } from "./page-width"
import { useMoreAction } from "./use-more-action"

/** メニューのいちばん上に並べる画面（元のアプリの下のタブ「ホーム」「よく注文」。現場看護師も使う） */
const MAIN_PAGES = [
  { href: "/", title: "ホーム", icon: Home01Icon },
  { href: "/fav", title: "よく注文", icon: StarIcon },
] as const

/**
 * メニューボタン（右端、どの幅でも）。押すとボタンの下に小さな一覧（ドロップダウン）が出る。
 * 中身：ホーム・よく注文 ＋「その他」の中身（その人が使える物だけ）。「その他」という入口は挟まない。
 * 現場看護師は ホーム・よく注文・履歴・使う人の切り替え（試作用）だけ。シンプル表示では棚卸し・QR を出さない
 */
function MenuButton({ role }: { role: Role }) {
  const pathname = usePathname()
  const run = useMoreAction()
  const simple = useSimple()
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
          {MAIN_PAGES.map((p) => {
            const here = pathname === p.href
            return (
              <DropdownMenuItem key={p.href} asChild className={cn(here && "font-bold text-primary")}>
                <Link href={p.href} aria-current={here ? "page" : undefined}>
                  <HugeiconsIcon icon={p.icon} strokeWidth={here ? 2.2 : 1.8} />
                  {p.title}
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {menuItemsFor(role, simple, true).filter((m) => allowedFor(m.who, role)).map((m) => (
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

/** 発注のカゴを開くボタン。入っている品数を右上に出す。ログインしていない人には出ない（AppHeader は中の画面だけ） */
function CartButton() {
  const { openCart } = useSheets()
  const count = useStore().state.cart?.length ?? 0
  return (
    <Button variant="ghost" size="icon-lg" aria-label={`発注のカゴを開く（${count}品）`} className="relative md:border-ring" onClick={openCart}>
      <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} className="size-6" />
      {count ? (
        <span className="type-num absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
          {count}
        </span>
      ) : null}
    </Button>
  )
}

/**
 * 画面上の帯。医院の名前（小さく）とその画面の題（h1）、右に画面ごとのボタン（actions）。
 * 題とボタンは画面ごとに違うので、レイアウトではなく各画面（AppPage）から渡す。
 * 使う人の切り替えは、どの役割でもメニューから（帯には名前を出さない）。
 */
export function AppHeader({
  title,
  actions,
  role,
}: {
  title: string
  /** 右端に置くボタン（例：ホームの検索ボタン） */
  actions?: React.ReactNode
  /** 使う人の役割。メニューに出す項目を絞る */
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
        {/* 右端：画面ごとのボタン、その右にメニューボタン */}
        {/* スマホは枠なしのアイコンの余白ぶん右へ寄せる。枠の付くタブレット・PC は本文の右端にそろえる */}
        <div className="-mr-2 flex shrink-0 items-center gap-1 md:mr-0">
          {actions}
          <CartButton />
          <MenuButton role={role} />
        </div>
      </div>
    </header>
  )
}
