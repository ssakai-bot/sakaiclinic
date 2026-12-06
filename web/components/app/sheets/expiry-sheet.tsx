"use client"

// 使用期限の登録（元のアプリの shExp）。在庫がある期限ごとに、日付と数を直す。別の期限の分も足せる。
// 保存すると、変えた分だけ「棚卸し調整」（メモ：期限の登録）として記録する → 7秒「取り消す」付きのトースト。
// 期限の登録は在庫担当・管理者だけ（現場看護師には入力欄を出さない）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { expiryOps } from "@/lib/domain/actions"
import { useStore } from "@/lib/store/store"
import { buildExpiryForm } from "@/lib/view/product"

import { CautionIcon } from "../caution-icon"
import { SheetProduct } from "./sheet-product"
import { useSheets } from "./sheets-context"

/** 数の入力欄の文字 → 数（空なら null＝元のまま。負は 0） */
function parseCount(value: string): number | null {
  if (value.trim() === "") return null
  return Math.max(0, Number.parseInt(value, 10) || 0)
}

function daysText(daysLeft: number | null): string {
  if (daysLeft == null) return "期限が未入力です"
  if (daysLeft < 0) return "期限切れ"
  if (daysLeft === 0) return "今日まで"
  return `あと${daysLeft}日`
}

export function ExpirySheet({ pid, openedAt }: { pid: string; openedAt: number }) {
  const { state, me, addExpiryEdit, cancel } = useStore()
  const { close } = useSheets()
  // シートを開いた時点の数で決める（開いている間に数が変わっても、入れた値は動かさない）
  const [form] = React.useState(() => buildExpiryForm(state, pid, new Date(openedAt)))
  // ロットごとの日付と数（入力中は空にもなるので文字のまま）
  const [edits, setEdits] = React.useState(() =>
    Object.fromEntries((form?.lots ?? []).map((l) => [l.lotId, { exp: l.exp ?? "", qty: String(l.qty) }]))
  )
  const [addExp, setAddExp] = React.useState("")
  const [addQty, setAddQty] = React.useState("")
  const [tried, setTried] = React.useState(false)

  if (!form) return <p className="type-body">この物品は見つかりませんでした。</p>

  const canEdit = me.role !== "staff"
  const addN = parseCount(addQty) ?? 0
  const addError = tried && addN > 0 && !addExp

  const edit = (lotId: string, patch: Partial<{ exp: string; qty: string }>) =>
    setEdits((e) => ({ ...e, [lotId]: { ...e[lotId], ...patch } }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (addN > 0 && !addExp) return
    const ops = expiryOps(
      form.lots.map((l) => ({
        lotId: l.lotId,
        exp: l.exp,
        qty: l.qty,
        newExp: edits[l.lotId].exp || null,
        newQty: parseCount(edits[l.lotId].qty),
      })),
      addExp ? { exp: addExp, qty: addN } : null
    )
    close()
    if (!ops.length) {
      toast("変更はありませんでした")
      return
    }
    const group = addExpiryEdit(pid, ops)
    toast(`${form.product.name} の期限を保存しました`, {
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

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <SheetProduct product={form.product} stock={form.stock} unit={form.unit} />
      <p className="type-body text-muted-foreground">
        日付や数を直して保存すると、「棚卸し調整」として記録されます。
      </p>

      <FieldSet>
        <FieldLegend variant="label">期限ごとの数</FieldLegend>
        {form.lots.length ? (
          <FieldGroup className="gap-4">
            {form.lots.map((l, i) => (
              // 1行 = 日付（広く）＋ 数（狭く）、その下に残りの日数
              <Field key={l.lotId} className="gap-1.5">
                <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
                  <Input
                    type="date"
                    aria-label={`${i + 1}つ目の期限`}
                    value={edits[l.lotId].exp}
                    onChange={(e) => edit(l.lotId, { exp: e.target.value })}
                    disabled={!canEdit}
                    className="type-num h-8"
                  />
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label={`${i + 1}つ目の数（${form.unit}）`}
                    value={edits[l.lotId].qty}
                    onChange={(e) => edit(l.lotId, { qty: e.target.value })}
                    disabled={!canEdit}
                    className="type-num h-8 text-right"
                  />
                </div>
                <p className="type-caption">{daysText(l.daysLeft)}</p>
              </Field>
            ))}
          </FieldGroup>
        ) : (
          <p className="type-caption">在庫はありません</p>
        )}
      </FieldSet>

      {canEdit ? (
        <>
          <FieldSet>
            <FieldLegend variant="label">別の期限を追加</FieldLegend>
            <Field data-invalid={addError || undefined} className="gap-1.5">
              <FieldLabel className="sr-only" htmlFor="expiry-add-date">
                追加する期限
              </FieldLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
                <Input
                  id="expiry-add-date"
                  type="date"
                  value={addExp}
                  onChange={(e) => setAddExp(e.target.value)}
                  aria-invalid={addError || undefined}
                  className="type-num h-8"
                />
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="数"
                  aria-label={`追加する数（${form.unit}）`}
                  value={addQty}
                  onChange={(e) => setAddQty(e.target.value)}
                  className="type-num h-8 text-right"
                />
              </div>
              {addError ? (
                <FieldError>
                  <CautionIcon />
                  追加する分は、期限の日付を入れてください
                </FieldError>
              ) : null}
            </Field>
          </FieldSet>
          <Button type="submit" size="lg" className="h-12 touch:h-16 w-full">
            保存する
          </Button>
        </>
      ) : (
        <Alert>
          {/* 注意ではなくお知らせなので「i」の印 */}
          <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
          <AlertDescription>期限の登録は在庫担当・管理者ができます。</AlertDescription>
        </Alert>
      )}
    </form>
  )
}
