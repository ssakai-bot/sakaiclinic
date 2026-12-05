import { cn } from "cn"

import { demoCurrentUser } from "@/lib/demo/state"

import { AppHeader } from "./app-header"

/**
 * アプリの1画面：上の帯（題と使う人）＋ 中身。
 * スマホで使う前提で、中身は幅 512px までの1列。PC で開いても同じ1列を中央に置く。
 */
export function AppPage({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  // いまはデザイン確認用の例のデータ。ログインを作るときに差し替える
  const me = demoCurrentUser()
  const hasNav = me.role !== "staff"
  return (
    <>
      <AppHeader title={title} subtitle={subtitle} userName={me.name} role={me.role} />
      <main
        className={cn(
          "mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 px-4 pt-4",
          // 下のタブ（56px）と iPhone のホームバーの分だけ、下を空ける
          hasNav ? "pb-[calc(5rem+env(safe-area-inset-bottom))]" : "pb-[calc(2rem+env(safe-area-inset-bottom))]"
        )}
      >
        {children}
      </main>
    </>
  )
}
