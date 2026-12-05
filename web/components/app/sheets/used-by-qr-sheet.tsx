"use client"

// QR を読んで開いたとき（アドレスの ?use=）に「使った」を1つ登録したあとの知らせ。
// 読んだ人が間違いに気づけるよう、何を・いくつ・残りいくつかを見せ、その場で取り消せる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { totals } from "@/lib/domain/stock"
import { useStore } from "@/lib/store/store"
import { productTile } from "@/lib/view/product-image"

import { SheetProduct } from "./sheet-product"
import { useSheets } from "./sheets-context"

export function UsedByQrSheet({ pid, group }: { pid: string; group: string }) {
  const { state, cancel } = useStore()
  const { close } = useSheets()
  const p = state.products.find((x) => x.id === pid)
  const stock = React.useMemo(() => totals(state.moves).byProduct.get(pid) ?? 0, [state.moves, pid])
  if (!p) return null
  return (
    <>
      <SheetProduct product={productTile(p)} stock={stock} unit={p.unit} />
      <p className="type-body flex items-center gap-2 font-semibold text-status-ok">
        <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-5 shrink-0" />
        1{p.unit} 使用を登録しました（残り {stock}
        {p.unit}）
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          className="h-12 touch:h-16"
          onClick={() => {
            cancel(group)
            close()
            toast("取り消しました")
          }}
        >
          取り消す
        </Button>
        <Button size="lg" className="h-12 touch:h-16" onClick={close}>
          閉じる
        </Button>
      </div>
    </>
  )
}
