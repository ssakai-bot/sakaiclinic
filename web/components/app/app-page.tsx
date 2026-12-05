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
      <AppHeader title={title} actions={actions} withSidebar={hasNav} />
      <main
        className={cn(
          PAGE_WIDTH,
          "flex flex-1 flex-col gap-4 pt-4 md:gap-6 md:pt-6 md:pb-10",
          // スマホは下のタブ（56px）と iPhone のホームバーの分だけ、下を空ける
          hasNav
            ? "pb-[calc(5rem+env(safe-area-inset-bottom))]"
            : "pb-[calc(2rem+env(safe-area-inset-bottom))]"
        )}
      >
        {children}
      </main>
    </>
  )
}
