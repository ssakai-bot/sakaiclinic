import { AppPage } from "@/components/app/app-page"

import { FavScreen } from "./_components/fav-screen"

/** よく注文：お気に入り（★）に入れた物品だけを並べる（元のアプリの下のタブ「よく注文」。現場看護師も使う） */
export default function FavPage() {
  return (
    <AppPage title="よく注文">
      <FavScreen />
    </AppPage>
  )
}
