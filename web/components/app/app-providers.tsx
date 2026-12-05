"use client"

// アプリの画面全体で使う物：在庫のデータ（いまは画面のメモリ）と、作業のシートを出す場所
import { StoreProvider } from "@/lib/store/store"

import { SheetsProvider } from "./sheets/sheet-host"

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <SheetsProvider>{children}</SheetsProvider>
    </StoreProvider>
  )
}
