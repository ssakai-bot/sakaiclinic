"use client"

// アプリの画面全体で使う物：在庫のデータ（いまは画面のメモリ）と、作業のシートを出す場所。
// 画面の外枠は、使っている人の役割で変わる（使う人を切り替えると、その場で変わる）
import { StoreProvider, useStore } from "@/lib/store/store"

import { AppShell } from "./app-shell"
import { SheetsProvider } from "./sheets/sheet-host"

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <SheetsProvider>
        <RoleFrame>{children}</RoleFrame>
      </SheetsProvider>
    </StoreProvider>
  )
}

/**
 * 画面の切り替え（スマホは上の帯のメニューボタンのドロップダウン、タブレット・PC は左のサイドバー）は
 * 在庫担当・管理者だけ。現場看護師はホーム1画面
 */
function RoleFrame({ children }: { children: React.ReactNode }) {
  const { me } = useStore()
  if (me.role === "staff") return <div className="flex min-h-svh flex-col">{children}</div>
  return <AppShell>{children}</AppShell>
}
