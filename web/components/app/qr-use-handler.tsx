"use client"

// 物品の QR をスマホの標準カメラで読むと、アプリのアドレス（…/?use=P-001）が開く。
// 保存した中身を読み終えてから、その物品を1つ「使った」として登録し、取り消せる知らせを出す。
// 再読み込みで二重に登録しないよう、先にアドレスから ?use= を消す。
// シンプル表示（使ったを登録しない）のときは、登録せずに物品の詳細を開く（元のアプリと同じ）
import * as React from "react"
import { toast } from "sonner"

import { isSimple } from "@/lib/domain/simple"
import { qrToId } from "@/lib/domain/qr"
import { useStore } from "@/lib/store/store"

import { useSheets } from "./sheets/sheets-context"

export function QrUseHandler() {
  const { state, loaded, addUse } = useStore()
  const { openUsedByQr, openDetail } = useSheets()
  const done = React.useRef(false)

  React.useEffect(() => {
    if (!loaded || done.current) return
    done.current = true
    const url = new URL(window.location.href)
    const raw = url.searchParams.get("use")
    if (!raw) return
    url.searchParams.delete("use")
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash)
    const pid = qrToId(`?use=${raw}`)
    const p = state.products.find((x) => x.id === pid)
    if (!p) {
      toast.error(`この物品（${pid}）は登録されていません`)
      return
    }
    if (!p.active) {
      toast.error(`${p.name} は「使っていない」物品になっています`, { description: "管理の「使う物品」で戻せます" })
      return
    }
    if (isSimple(state.settings)) {
      openDetail(p.id)
      return
    }
    openUsedByQr(p.id, addUse(p.id, 1))
  }, [loaded, state.products, state.settings, addUse, openUsedByQr, openDetail])

  return null
}
