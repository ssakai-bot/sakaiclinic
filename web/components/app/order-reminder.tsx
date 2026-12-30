"use client"

// 発注忘れのお知らせ（ホーム）。アプリを開いたままでも、1分ごとに確かめる。
// 決まりは lib/domain/order-reminder.ts。アプリを閉じている間は知らせない
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { AlertCircleIcon, ShoppingCart01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { overdueCart } from "@/lib/domain/order-reminder"
import { canPlaceOrder } from "@/lib/domain/types"
import { useStore } from "@/lib/store/store"

import { useSheets } from "./sheets/sheets-context"

export function OrderReminder() {
  const { state, me } = useStore()
  const { openCart } = useSheets()
  const [now, setNow] = React.useState(() => new Date())
  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const count = overdueCart(state, now).length
  if (!count) return null
  const canPlace = canPlaceOrder(me)

  return (
    // 見落とすと困るので、赤い太枠をゆっくり点滅させる（DESIGN.md §3.2）。動きを減らす設定の人には点滅させない
    <div
      role="alert"
      className="flex animate-[order-reminder-blink_1.6s_ease-in-out_infinite] flex-col gap-2 rounded-xl border-[5px] border-status-low bg-card px-3 py-2 motion-reduce:animate-none"
    >
      <div className="flex items-center justify-center gap-2 text-status-low">
        <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2.5} aria-hidden="true" className="size-6 shrink-0" />
        <p className="min-w-0 text-base font-bold">発注していない品が{count}品あります</p>
      </div>
      {canPlace ? null : <p className="text-center text-sm">担当の人に知らせてください。</p>}
      <Button size="lg" className="h-9 w-full bg-status-low text-sm text-background hover:bg-status-low/90 touch:h-11" onClick={openCart}>
        <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
        {canPlace ? "カゴを開いて発注する" : "カゴを開く"}
      </Button>
    </div>
  )
}
