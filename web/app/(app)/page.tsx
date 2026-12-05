import { connection } from "next/server"

import { AppPage } from "@/components/app/app-page"
import { demoState } from "@/lib/demo/state"
import { buildHomeView } from "@/lib/view/home"

import { HomeScreen } from "./_components/home-screen"
import {
  HomeQrButton,
  HomeSearchButton,
  HomeSearchProvider,
} from "./_components/home-search"

export default async function HomePage() {
  // 「今日」「あと○日」はアクセスした時点で計算する（ビルドした日で止まらないように）
  await connection()
  const view = buildHomeView(demoState, new Date())
  return (
    // 帯の虫眼鏡ボタンと中身の検索欄で、出す・隠すと検索の文字を分け合う
    <HomeSearchProvider>
      <AppPage
        title="今日の在庫"
        actions={
          <>
            <HomeQrButton />
            <HomeSearchButton />
          </>
        }
      >
        <HomeScreen view={view} />
      </AppPage>
    </HomeSearchProvider>
  )
}
