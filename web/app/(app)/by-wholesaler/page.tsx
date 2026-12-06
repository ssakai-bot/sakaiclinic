import { AppPage } from "@/components/app/app-page"

import { ByWholesalerScreen } from "./_components/by-wholesaler-screen"

/** 卸ごとの商品：どの卸から何を買っているかを一覧で見る（元のアプリの「その他 > 卸ごとの商品」） */
export default function ByWholesalerPage() {
  return (
    <AppPage title="卸ごとの商品">
      <ByWholesalerScreen />
    </AppPage>
  )
}
