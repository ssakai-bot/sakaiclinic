import { connection } from "next/server"

import { AppPage } from "@/components/app/app-page"

import { HistoryScreen } from "./_components/history-screen"

export default async function HistoryPage() {
  // 期間の「今日」はアクセスした時点で決める（ビルドした日で止まらないように。ホームと同じ）
  await connection()
  const now = new Date().toISOString()
  return (
    <AppPage title="履歴">
      <HistoryScreen now={now} />
    </AppPage>
  )
}
