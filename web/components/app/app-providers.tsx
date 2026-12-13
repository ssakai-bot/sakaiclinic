"use client"

// アプリの画面全体で使う物：在庫のデータ（いまは画面のメモリ）と、作業のシートを出す場所。
// 画面の切り替えは、どの幅でも上の帯のメニューボタン（AppHeader）。左のサイドバーは置かない（PC で幅を食うだけなので）
import { StoreProvider } from "@/lib/store/store"

import { AuthGate } from "./auth-gate"
import { QrUseHandler } from "./qr-use-handler"
import { SheetsProvider } from "./sheets/sheet-host"

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <StoreProvider>
        <SheetsProvider>
          <div className="flex min-h-svh flex-col">{children}</div>
          <QrUseHandler />
        </SheetsProvider>
      </StoreProvider>
    </AuthGate>
  )
}
