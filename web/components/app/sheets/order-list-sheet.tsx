"use client"

// 発注リスト（元のアプリの shCopy）。卸業者ごとの、まだ届いていない発注の注文文。
// メールや FAX に貼り付けて使う。コピーできない端末では、文字を選んだ状態にして長押しでコピーしてもらう。
// 前に送った分を重ねて送らないように、「いちばん新しい回の分」と「届いていない分すべて」を切り替えられる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Copy01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/lib/store/store"
import { monthDayJa } from "@/lib/domain/dates"
import { buildOrderListText, latestOrderAt, wholesalersOrderedAt } from "@/lib/view/product"
import { orderSlot } from "@/lib/view/cart"

/** 「12月30日 午前」 */
const slotLabel = (at: string) => `${monthDayJa(at)} ${orderSlot(new Date(at))}`

/** 1社分の発注文と、コピーするボタン */
function OrderText({ id, label, text }: { id: string; label: string; text: string }) {
  const ref = React.useRef<HTMLTextAreaElement>(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast("コピーしました")
    } catch {
      // クリップボードを使えない（古い端末・許可なし）ときは、選んだ状態にして手でコピーしてもらう
      ref.current?.focus()
      ref.current?.select()
      toast("文字を選択しました。長押し（右クリック）でコピーしてください")
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Textarea id={id} ref={ref} readOnly value={text} className="type-body min-h-48" />
      </Field>
      <Button size="lg" className="h-12 touch:h-16 w-full" onClick={copy}>
        <HugeiconsIcon icon={Copy01Icon} strokeWidth={2} data-icon="inline-start" />
        コピーする
      </Button>
    </div>
  )
}

export function OrderListSheet({ wid, openedAt }: { wid: string; openedAt: number }) {
  const { state } = useStore()
  // 開いた時点の内容で作る。開いている間に発注が増えても、文面は開いたときのまま
  const [lists] = React.useState(() => {
    const now = new Date(openedAt)
    const at = latestOrderAt(state, wid)
    return {
      at,
      latest: at ? buildOrderListText(state, wid, now, at) : null,
      all: buildOrderListText(state, wid, now),
    }
  })
  const [all, setAll] = React.useState(false)
  const list = all || !lists.latest ? lists.all : lists.latest

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Button variant={all ? "outline" : "default"} aria-pressed={!all} onClick={() => setAll(false)}>
          新しい分
        </Button>
        <Button variant={all ? "default" : "outline"} aria-pressed={all} onClick={() => setAll(true)}>
          届いていない全部
        </Button>
      </div>
      <p className="type-body text-muted-foreground">
        {all
          ? "前に送った分も入っています。そのまま送ると、二重の注文になることがあります。"
          : lists.at
            ? `${slotLabel(lists.at)}に発注した分です。`
            : "まだ発注がありません。"}
      </p>
      {list.count ? (
        <OrderText
          key={all ? "all" : "latest"}
          id="order-list-text"
          label={`${list.wholesaler} あて（${list.count}品目）`}
          text={list.text}
        />
      ) : (
        <p className="type-body">この分は、すべて届いています。</p>
      )}
    </>
  )
}

/** いま発注にした分の発注文。卸業者ごとに並べる */
export function PlacedSheet({ at, openedAt }: { at: string; openedAt: number }) {
  const { state } = useStore()
  // 保存に失敗すると発注は元に戻るので、開いたときの内容を持たずに、いまの内容から作る
  const lists = wholesalersOrderedAt(state, at).map((wid) => ({
    wid,
    ...buildOrderListText(state, wid, new Date(openedAt), at),
  }))

  if (!lists.length) {
    return <p className="type-body">この回の発注はありません。保存できなかったときは、カゴを確かめてください。</p>
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="type-body">
        卸業者にはまだ届いていません。下の文をコピーして、メールやFAXで送ってください。あとからは、ホームの「発注リスト」で出せます。
      </p>
      {lists.map((l) => (
        <OrderText key={l.wid} id={`placed-${l.wid}`} label={`${l.wholesaler} あて（${l.count}品目）`} text={l.text} />
      ))}
    </div>
  )
}
