import { connection } from "next/server"

import { AppPage } from "@/components/app/app-page"

import { HomeScreen } from "./_components/home-screen"
import {
  HomeSearchButton,
  HomeSearchProvider,
} from "./_components/home-search"

export default async function HomePage() {
  // 「今日」「あと○日」はアクセスした時点で計算する（ビルドした日で止まらないように）。
  // 中身は画面のメモリのデータから作るので（使った分などがすぐ反映される）、ここでは「いま」だけ決めて渡す。
  // サーバーとブラウザで同じ時刻を使うので、最初の表示がずれない
  await connection()
  const now = new Date().toISOString()
  return (
    // 帯の虫眼鏡ボタンと中身の検索欄で、出す・隠すと検索の文字を分け合う
    <HomeSearchProvider>
      <AppPage
        title="今日の在庫"
        actions={<HomeSearchButton />}
      >
        <HomeScreen now={now} />
      </AppPage>
    </HomeSearchProvider>
  )
}
