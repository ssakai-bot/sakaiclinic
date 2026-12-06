import { AppPage } from "@/components/app/app-page"

import { HistoryScreen } from "./_components/history-screen"

export default function HistoryPage() {
  // 期間の「今日」は、ブラウザで開いた時点で決める（HistoryScreen の useNow。ホームと同じ）
  return (
    <AppPage title="履歴">
      <HistoryScreen />
    </AppPage>
  )
}
