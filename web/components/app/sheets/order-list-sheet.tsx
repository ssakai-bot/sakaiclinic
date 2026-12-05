"use client"

// 発注リスト（元のアプリの shCopy）。卸業者ごとの、まだ届いていない発注の注文文。
// メールや FAX に貼り付けて使う。コピーできない端末では、文字を選んだ状態にして長押しでコピーしてもらう
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Copy01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/lib/store/store"
import { buildOrderListText } from "@/lib/view/product"

export function OrderListSheet({ wid, openedAt }: { wid: string; openedAt: number }) {
  const { state } = useStore()
  // 日付は開いた時点。開いている間に発注が増えても、文面は開いたときのまま
  const [list] = React.useState(() => buildOrderListText(state, wid, new Date(openedAt)))
  const ref = React.useRef<HTMLTextAreaElement>(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(list.text)
      toast("コピーしました")
    } catch {
      // クリップボードを使えない（古い端末・許可なし）ときは、選んだ状態にして手でコピーしてもらう
      ref.current?.focus()
      ref.current?.select()
      toast("文字を選択しました。長押し（右クリック）でコピーしてください")
    }
  }

  return (
    <>
      <p className="type-body text-muted-foreground">
        まだ届いていない発注の一覧です。メールやFAXに貼り付けて使えます。
      </p>
      <Field>
        <FieldLabel htmlFor="order-list-text">
          {list.wholesaler} あて（{list.count}品目）
        </FieldLabel>
        <Textarea id="order-list-text" ref={ref} readOnly value={list.text} className="type-body min-h-48" />
      </Field>
      <Button size="lg" className="h-12 touch:h-16 w-full" onClick={copy}>
        <HugeiconsIcon icon={Copy01Icon} strokeWidth={2} data-icon="inline-start" />
        コピーする
      </Button>
    </>
  )
}
