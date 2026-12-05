"use client"

// 納品の登録（発注から届いた）・入荷の登録（発注によらない。サンプルなど）。元のアプリの shRecv と同じ流れ。
// 届いた数（最初は、まだ届いていない数）と、期限を管理する物品なら使用期限（箱に書いてある日付）を入れて登録
// → シートを閉じて「取り消す」付きのトースト（7秒）。全部届けば発注は「納品済み」、足りなければ「一部納品」。
// 発注した本人と在庫担当・管理者は、ここから発注そのものを取り消せる（確認を挟む）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Building03Icon, PackageReceiveIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useStore } from "@/lib/store/store"
import { buildReceiveForm } from "@/lib/view/product"

import { TONE } from "../wholesaler-tone"
import { parseQty, QtyStepper } from "./qty-stepper"
import { SheetProduct } from "./sheet-product"
import { useSheets, type ReceiveTarget } from "./sheets-context"

export function ReceiveSheet({ target }: { target: ReceiveTarget }) {
  const { state, me, addReceive, cancel, cancelOrder } = useStore()
  const { close } = useSheets()
  // シートを開いた時点の中身で決める（開いている間に数が変わっても、入れた値は動かさない）
  const [form] = React.useState(() => buildReceiveForm(state, target, me))
  const [qty, setQty] = React.useState(() => String(form?.defaultQty ?? 1))
  const [exp, setExp] = React.useState("")
  // 登録を押したあとにだけ出す（入れている途中から赤くしない）
  const [tried, setTried] = React.useState(false)

  if (!form) return <p className="type-body">この発注は見つかりませんでした。</p>

  const n = parseQty(qty)
  const o = form.order
  const name = form.product.name
  const qtyError = tried && n == null
  const expError = tried && form.track && !exp

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (n == null || (form.track && !exp)) return
    const group = addReceive({ pid: form.product.id, n, exp: form.track ? exp : null, orderId: o?.id ?? null })
    close()
    // 発注から届いたときは、登録したあとの発注の状態も伝える
    const status = o ? (o.received + n >= o.qty ? "納品済み" : "一部納品") : null
    toast(`${name} ${n}${form.unit} 入荷しました${status ? `（${status}）` : ""}`, {
      duration: 7000,
      action: {
        label: "取り消す",
        onClick: () => {
          cancel(group)
          toast("取り消しました")
        },
      },
    })
  }

  const cancelThisOrder = () => {
    if (!o) return
    cancelOrder(o.id)
    close()
    toast("発注を取り消しました")
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <SheetProduct product={form.product} stock={form.stock} unit={form.unit} after={form.stock + (n ?? 0)} />

      {o ? (
        <dl className="type-body grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
          <dt className="text-muted-foreground">発注日</dt>
          <dd>
            {o.orderedOn}（{o.by}）
          </dd>
          <dt className="text-muted-foreground">卸業者</dt>
          <dd>
            <span className={cn("inline-flex items-center gap-1", TONE[o.wholesalerTone].text)}>
              <HugeiconsIcon icon={Building03Icon} strokeWidth={2} aria-hidden="true" className="size-4" />
              {o.wholesaler}
            </span>
          </dd>
          <dt className="text-muted-foreground">発注数</dt>
          <dd>
            <span className="type-num">{o.qty}</span>
            {form.unit}（届いた <span className="type-num">{o.received}</span>
            {form.unit}）
          </dd>
          {o.note ? (
            <>
              <dt className="text-muted-foreground">メモ</dt>
              <dd className="min-w-0 break-words">{o.note}</dd>
            </>
          ) : null}
        </dl>
      ) : (
        <p className="type-caption">サンプルなど、発注していない物が届いたときに使います。</p>
      )}

      <FieldGroup>
        <Field data-invalid={qtyError || undefined}>
          <FieldLabel htmlFor="receive-qty">届いた数（{form.unit}）</FieldLabel>
          <QtyStepper id="receive-qty" value={qty} onChange={setQty} />
          {qtyError ? <FieldError>届いた数を1以上で入れてください</FieldError> : null}
        </Field>

        {form.track ? (
          <Field data-invalid={expError || undefined}>
            <FieldLabel htmlFor="receive-exp">使用期限</FieldLabel>
            <Input
              id="receive-exp"
              type="date"
              value={exp}
              onChange={(e) => setExp(e.target.value)}
              aria-invalid={expError || undefined}
              className="type-num h-8"
            />
            {expError ? (
              <FieldError>使用期限を入れてください（箱に書いてある日付）</FieldError>
            ) : (
              <FieldDescription>箱に書いてある日付を入れてください</FieldDescription>
            )}
          </Field>
        ) : null}
      </FieldGroup>

      {/* 主な操作は塗りの default（緑）。ホームの「納品登録」と同じ色 */}
      <Button type="submit" size="lg" className="w-full">
        <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
        届いた分を登録する
      </Button>

      {o?.canCancel ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="destructive" size="lg" className="w-full">
              この発注を取り消す
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>発注を取り消しますか</AlertDialogTitle>
              <AlertDialogDescription>
                {name} {o.qty}
                {form.unit}（{o.received > 0 ? "一部納品" : "発注済み"}）を取り消します。記録は履歴に残ります。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>やめる</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={cancelThisOrder}>
                取り消す
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </form>
  )
}
