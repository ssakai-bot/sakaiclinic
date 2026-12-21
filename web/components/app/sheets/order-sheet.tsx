"use client"

// 発注のカゴに入れる（現場看護師・在庫担当・管理者のだれでも）。実際の発注は、午前・午後に在庫担当か管理者がカゴからまとめて行う（cart-sheet.tsx）。
// 数（最初は定数まで足りない分）・卸業者・メモを決めて入れる → シートを閉じて「取り消す」付きのトースト（7秒）。
// まだ届いていない同じ物の発注があれば、先に注意を出し、「やめる」「それでもカゴに入れる」の2つにする（二重発注を防ぐ）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, Building03Icon, ShoppingCart01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useStore } from "@/lib/store/store"
import { buildOrderForm } from "@/lib/view/product"

import { AutoGrowTextarea } from "../auto-grow-textarea"
import { CautionIcon } from "../caution-icon"
import { TONE } from "../wholesaler-tone"
import { parseQty, QtyStepper } from "./qty-stepper"
import { SheetProduct } from "./sheet-product"
import { useSheets } from "./sheets-context"

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })

export function OrderSheet({ pid }: { pid: string }) {
  const { state, me, addToCart } = useStore()
  const { close } = useSheets()
  // シートを開いた時点の中身で決める（開いている間に数が変わっても、入れた値は動かさない）
  const [form] = React.useState(() => buildOrderForm(state, pid, me.role))
  const [qty, setQty] = React.useState(() => String(form?.defaultQty ?? 1))
  const [wid, setWid] = React.useState(() => form?.defaultWid ?? "")
  const [note, setNote] = React.useState("")

  if (!form) return <p className="type-body">この物品は見つかりませんでした。</p>

  const n = parseQty(qty)
  const chosen = form.wholesalers.find((w) => w.id === wid)
  const name = form.product.name

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (n == null || !chosen) return
    addToCart({ pid, wid: chosen.id, qty: n, note: note.trim() })
    close()
    toast(`${name} ${n}${form.unit} をカゴに入れました`, {
      duration: 7000,
      action: {
        label: "取り消す",
        // 入れた数だけ引く（同じ物を別の人も入れていたら、その分は残る）
        onClick: () => {
          addToCart({ pid, wid: chosen.id, qty: -n, note: "" })
          toast("取り消しました")
        },
      },
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {/* 届いたあとの在庫（いま＋発注する数）。ほかのシートと同じ「いま → ○○後」の形 */}
      <SheetProduct
        product={form.product}
        stock={form.stock}
        unit={form.unit}
        after={form.stock + (n ?? 0)}
        afterLabel="発注後"
      />

      {form.inCart ? (
        <Alert>
          <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} />
          <AlertTitle>もうカゴに入っています</AlertTitle>
          <AlertDescription>
            {form.inCart.by ? `${form.inCart.by} さんが入れた分など、` : ""}いま {form.inCart.qty}
            {form.unit} 入っています。入れると、その数に足されます。
          </AlertDescription>
        </Alert>
      ) : null}

      {form.pending.length ? (
        <Alert variant="warn">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>まだ届いていない発注があります</AlertTitle>
          <AlertDescription>
            {form.pending.map((o) => (
              <p key={o.orderId}>
                {o.orderedOn}に {o.by ? `${o.by} さんが ` : ""}{o.qty}
                {form.unit} 発注済みです（納品済み {o.received}
                {form.unit}）
              </p>
            ))}
          </AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup>
        <Field>
          {/* 見出しの行の右に、選んだ卸業者での合計（単価が分かる人＝在庫担当・管理者だけ）。数を変えるとすぐ変わる */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <FieldLabel htmlFor="order-qty">必要な数（{form.unit}）</FieldLabel>
            {form.showPrice && chosen ? (
              <FieldDescription aria-live="polite">
                {chosen.price == null ? (
                  `${chosen.name}の単価は未登録です`
                ) : (
                  <>
                    単価 {yen.format(chosen.price)} × {n ?? 0}
                    {form.unit} ＝ <b className="type-num text-foreground">{yen.format(chosen.price * (n ?? 0))}</b>
                  </>
                )}
              </FieldDescription>
            ) : null}
          </div>
          <QtyStepper id="order-qty" value={qty} onChange={setQty} />
        </Field>

        {/* 卸業者は多くても4〜5社なので、全部並べて1つ選ぶ（ToggleGroup）。名前と建物のアイコンは卸業者の色 */}
        <FieldSet>
          <FieldLegend variant="label">卸業者</FieldLegend>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            value={wid}
            // もう一度押しても選択を外さない（必ずどれか1つ）
            onValueChange={(v) => v && setWid(v)}
            className="grid w-full grid-cols-2 sm:grid-cols-3"
          >
            {form.wholesalers.map((w) => (
              <ToggleGroupItem
                key={w.id}
                value={w.id}
                className="h-auto min-h-11 flex-col gap-0.5 py-2 data-[state=on]:border-primary data-[state=on]:bg-primary/5"
              >
                <span className={cn("inline-flex items-center gap-1 font-bold", TONE[w.tone].text)}>
                  <HugeiconsIcon icon={Building03Icon} strokeWidth={2} aria-hidden="true" className="size-4" />
                  {w.name}
                </span>
                {form.showPrice ? (
                  <span className="type-num font-normal text-muted-foreground">
                    {w.price == null ? "単価なし" : yen.format(w.price)}
                  </span>
                ) : null}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FieldSet>

        <Field>
          {/* 見出しの行の右に、書いてはいけない物の注意（入力欄の下より先に目に入る） */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <FieldLabel htmlFor="order-note">メモ（任意）</FieldLabel>
            <FieldDescription className="text-status-warn">
              <CautionIcon />
              患者さんの情報は書かないでください
            </FieldDescription>
          </div>
          {/* Enter は改行（押しても発注しない）。3行までは伸び、それより長いと中でスクロール */}
          <AutoGrowTextarea
            id="order-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例：急ぎ"
            maxLength={60}
          />
        </Field>
      </FieldGroup>

      {/* ボタンのすぐ下に、このボタンの意味（カゴに入れるだけで、発注はまだ）を短く添える */}
      <div className="flex flex-col gap-2">
        {form.pending.length ? (
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="lg" className="h-12 touch:h-16" onClick={close}>
              やめる
            </Button>
            <Button type="submit" variant="order" size="lg" className="h-12 touch:h-16" disabled={n == null}>
              それでもカゴに入れる
            </Button>
          </div>
        ) : (
          <Button type="submit" variant="order" size="lg" className="h-12 touch:h-16 w-full" disabled={n == null}>
            <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
            カゴに入れる
          </Button>
        )}
        <p className="type-caption">
          カゴに入れるだけで、まだ発注にはなりません。午前・午後に、在庫担当か管理者がカゴからまとめて発注します。
        </p>
      </div>
    </form>
  )
}
