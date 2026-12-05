"use client"

import { cn } from "cn"

import { useStore } from "@/lib/store/store"

import { AppHeader } from "./app-header"
import { PAGE_WIDTH } from "./page-width"

/** アプリの1画面：上の帯（題と、画面ごとのボタン actions）＋ 中身 */
export function AppPage({
  title,
  actions,
  children,
}: {
  title: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  // いま使っている人（試作では「使う人の切り替え」で変わる。ログインを作るときに差し替える）
  const { me } = useStore()
  const hasNav = me.role !== "staff"
  return (
    <>
      <AppHeader title={title} actions={actions} withSidebar={hasNav} role={me.role} />
      <main
        className={cn(
          PAGE_WIDTH,
          // 下は iPhone のホームバーの分も空ける
          "flex flex-1 flex-col gap-4 pt-1 pb-[calc(2rem+env(safe-area-inset-bottom))] md:gap-6 md:pt-3 md:pb-10"
        )}
      >
        {children}
      </main>
    </>
  )
}
