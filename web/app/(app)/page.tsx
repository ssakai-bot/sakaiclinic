import { connection } from "next/server"

import { AppPage } from "@/components/app/app-page"
import { demoState } from "@/lib/demo/state"
import { buildHomeView } from "@/lib/view/home"

import { HomeScreen } from "./_components/home-screen"

export default async function HomePage() {
  // 「今日」「あと○日」はアクセスした時点で計算する（ビルドした日で止まらないように）
  await connection()
  const view = buildHomeView(demoState, new Date())
  return (
    <AppPage title="今日の在庫" subtitle={view.today}>
      <HomeScreen view={view} />
    </AppPage>
  )
}
