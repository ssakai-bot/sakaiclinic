import { cn } from "cn"

import { demoCurrentUser } from "@/lib/demo/state"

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
  // いまはデザイン確認用の例のデータ。ログインを作るときに差し替える
  const me = demoCurrentUser()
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
