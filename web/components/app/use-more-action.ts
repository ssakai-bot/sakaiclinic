"use client"

// 「その他」の項目を押したときの動き。その他の画面と、スマホの上の帯のメニュー（AppHeader）で同じ物を使う
import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useStore } from "@/lib/store/store"

import { useAuth } from "./auth-gate"
import { useSheets } from "./sheets/sheets-context"

export function useMoreAction() {
  const { openUsers, confirm, close } = useSheets()
  const { reset } = useStore()
  const router = useRouter()
  const { signOut } = useAuth()
  return React.useCallback(
    (m: { key: string; title: string; href?: string }) => {
      // ドロップダウンから押したときは、メニューが閉じ切ってから開く（閉じる途中で別の窓を開くと、
      // 閉じたあとも画面が押せないままになることがある）
      setTimeout(() => {
        if (m.href) {
          router.push(m.href)
          return
        }
        switch (m.key) {
          case "user":
            openUsers()
            return
          case "logout":
            confirm({
              title: "ログアウトしますか",
              description: "次に使うときは、メールアドレスとパスワードを入れます。",
              okLabel: "ログアウト",
              onOk: () => {
                close()
                signOut()
              },
            })
            return
          case "reset":
            confirm({
              title: "例のデータに戻しますか",
              description: "この端末で登録した使用・発注・棚卸しなどがすべて消え、最初の状態に戻ります。",
              okLabel: "戻す",
              danger: true,
              onOk: () => {
                close()
                reset()
                toast("例のデータに戻しました")
              },
            })
            return
        }
      }, 0)
    },
    [openUsers, confirm, close, reset, router, signOut]
  )
}
