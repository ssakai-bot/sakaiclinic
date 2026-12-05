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
      <AppHeader title={title} actions={actions} hasMenu={hasNav} role={me.role} />
      <main
        className={cn(
          PAGE_WIDTH,
          // まとまりの間は左右の余白と同じ --page-gap。下は少し多めに、iPhone のホームバーの分も空ける
          "flex flex-1 flex-col gap-(--page-gap) pt-1 pb-[calc(var(--page-gap)*1.5+env(safe-area-inset-bottom))] md:pt-2"
        )}
      >
        {children}
      </main>
    </>
  )
}
