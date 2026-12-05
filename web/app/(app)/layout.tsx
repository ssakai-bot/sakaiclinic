import { cn } from "cn"

import { AppHeader } from "@/components/app/app-header"
import { BottomNav } from "@/components/app/bottom-nav"
import { demoCurrentUserId, demoState } from "@/lib/demo/state"

// アプリの画面の外枠（上の帯・下のタブ）。スマホで使う前提で、中身は幅 512px までの1列。
// PC で開いても同じ1列を中央に置く（在庫の作業はスマホ・タブレットでする）。
export default function AppLayout({ children }: { children: React.ReactNode }) {
  // いまはデザイン確認用の例のデータ。ログインを作るときに差し替える
  const me = demoState.users.find((u) => u.id === demoCurrentUserId) ?? demoState.users[0]
  const hasNav = me.role !== "staff"

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader userName={me.name} role={me.role} />
      <main
        className={cn(
          "mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 px-4 pt-4",
          // 下のタブ（56px）と iPhone のホームバーの分だけ、下を空ける
          hasNav ? "pb-[calc(5rem+env(safe-area-inset-bottom))]" : "pb-[calc(2rem+env(safe-area-inset-bottom))]"
        )}
      >
        {children}
      </main>
      {hasNav ? <BottomNav /> : null}
    </div>
  )
}
