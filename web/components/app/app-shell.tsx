"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Hospital01Icon } from "@hugeicons/core-free-icons"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
} from "@/components/ui/sidebar"

import { BottomNav } from "./bottom-nav"
import { isCurrentNav, NAV_ITEMS } from "./nav-items"

const DESKTOP_QUERY = "(min-width: 1024px)"

function subscribeDesktop(onChange: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

/**
 * PC（1024px 以上）か。サーバーでは画面の幅が分からないので「PC」として描き、
 * タブレットでは読み込み直後にサイドバーをアイコンだけに縮める。
 */
function useIsDesktop() {
  return React.useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  )
}

/** 左のサイドバー。タブレット・PC だけ（スマホは下のタブ） */
function AppSidebar() {
  const pathname = usePathname()
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <span className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <HugeiconsIcon icon={Hospital01Icon} strokeWidth={2} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="type-label truncate">在庫管理</span>
                  <span className="type-caption truncate">さいとう内科クリニック</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu aria-label="画面の切り替え">
              {NAV_ITEMS.map((item) => {
                const current = isCurrentNav(pathname, item.href)
                return (
                  <SidebarMenuItem key={item.href}>
                    {/* 縮めたとき（アイコンだけ）は、名前をツールチップで出す */}
                    <SidebarMenuButton asChild isActive={current} tooltip={item.label}>
                      <Link href={item.href} aria-current={current ? "page" : undefined}>
                        <HugeiconsIcon icon={item.icon} strokeWidth={current ? 2.2 : 1.8} />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {/* サイドバーの右端（マウスで押すと開け閉め）。shadcn の英語の名前を日本語に */}
      <SidebarRail aria-label="サイドバーを開く・閉じる" title="サイドバーを開く・閉じる" />
    </Sidebar>
  )
}

/**
 * 画面の切り替えがある人（在庫担当・管理者）の外枠。
 *   スマホ（〜767px）：下のタブ
 *   タブレット（768〜1023px）：左のサイドバーをアイコンだけに縮めて出す
 *   PC（1024px〜）：左のサイドバーを開いて出す
 * 開け閉めを手で変えたら、その幅の間はそれに従う。幅の区分が変わったら自動に戻す。
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const isDesktop = useIsDesktop()
  const [manual, setManual] = React.useState<{ desktop: boolean; open: boolean } | null>(null)
  const open = manual && manual.desktop === isDesktop ? manual.open : isDesktop

  return (
    <SidebarProvider open={open} onOpenChange={(next) => setManual({ desktop: isDesktop, open: next })}>
      <AppSidebar />
      {/* SidebarInset は <main> になり、各画面の <main>（AppPage）と二重になるので使わない */}
      <div className="flex min-h-svh min-w-0 flex-1 flex-col">{children}</div>
      <BottomNav />
    </SidebarProvider>
  )
}
