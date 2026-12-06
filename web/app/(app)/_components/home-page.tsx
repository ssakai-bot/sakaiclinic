"use client"

import { AppPage } from "@/components/app/app-page"
import { useSimple } from "@/lib/store/store"

import { HomeSearchButton } from "./home-search"

/** ホームの帯。題はシンプル表示（管理 > 設定）なら「発注と入荷」、ふだんは「今日の在庫」（元のアプリと同じ） */
export function HomeAppPage({ children }: { children: React.ReactNode }) {
  const simple = useSimple()
  return (
    <AppPage title={simple ? "発注と入荷" : "今日の在庫"} actions={<HomeSearchButton />}>
      {children}
    </AppPage>
  )
}
