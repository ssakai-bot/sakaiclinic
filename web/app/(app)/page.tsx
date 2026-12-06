import { HomeAppPage } from "./_components/home-page"
import { HomeScreen } from "./_components/home-screen"
import { HomeSearchProvider } from "./_components/home-search"

export default function HomePage() {
  // 「今日」「あと○日」の基準の時刻は、ブラウザで開いた時点で決める（HomeScreen の useNow）
  return (
    // 帯の虫眼鏡ボタンと中身の検索欄で、出す・隠すと検索の文字を分け合う
    <HomeSearchProvider>
      <HomeAppPage>
        <HomeScreen />
      </HomeAppPage>
    </HomeSearchProvider>
  )
}
