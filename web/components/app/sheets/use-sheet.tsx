"use client"

// 使用の登録（元のアプリの shUse と同じ流れ）。
// 数を決めて登録 → シートを閉じて「取り消す」付きのトースト（7秒）。
// アプリの在庫より多いときは止めずに注意を出し、もう一度押すと登録する（棚の数とずれているだけのことが多いので）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { totals } from "@/lib/domain/stock"
import { useStore } from "@/lib/store/store"

import { SheetProduct } from "./sheet-product"
import { useSheets } from "./sheets-context"

export function UseSheet({ pid }: { pid: string }) {
  const { state, addUse, cancel } = useStore()
  const { close } = useSheets()
  const p = state.products.find((x) => x.id === pid)
  const stock = React.useMemo(() => totals(state.moves).byProduct.get(pid) ?? 0, [state.moves, pid])
  // 入力中は空にもなるので文字のまま持つ
  const [qty, setQty] = React.useState("1")
  // アプリの在庫より多いと注意したあと、そのまま登録してよいか
  const [overConfirmed, setOverConfirmed] = React.useState(false)

  if (!p) return <p className="type-body">この物品は見つかりませんでした。</p>

  const n = Number.parseInt(qty, 10)
  const valid = Number.isFinite(n) && n >= 1
  const over = valid && n > stock
  const warn = over && overConfirmed
  const step = (d: number) => setQty(String(Math.max(1, (valid ? n : 0) + d)))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    if (over && !overConfirmed) {
      setOverConfirmed(true)
      return
    }
    const group = addUse(p.id, n)
    close()
    toast(`${p.name} ${n}${p.unit} 使用を登録しました`, {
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

  const tile = { id: p.id, name: p.name, img: p.img ? `/${p.img}` : null, cat: p.cat, low: false }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <SheetProduct product={tile} stock={stock} unit={p.unit} after={stock - (valid ? n : 0)} />

      <Field>
        <FieldLabel htmlFor="use-qty">使った数（{p.unit}）</FieldLabel>
        {/* －・＋で1つずつ、数字を直接打ってもよい。スマホは数字のキーボード */}
        <InputGroup size="lg">
          <InputGroupAddon>
            <InputGroupButton size="icon-sm" aria-label="1つ減らす" onClick={() => step(-1)} disabled={valid && n <= 1}>
              <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
            </InputGroupButton>
          </InputGroupAddon>
          <InputGroupInput
            id="use-qty"
            type="number"
            inputMode="numeric"
            min={1}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            aria-invalid={!valid}
            className="type-num text-center text-base font-bold"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-sm" aria-label="1つ増やす" onClick={() => step(1)}>
              <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>
          {p.track ? "使用期限の近い物から自動で減らします。" : ""}登録したあと7秒間は取り消せます。
        </FieldDescription>
      </Field>

      {warn ? (
        <Alert variant="warn">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>
            アプリの在庫は {stock}
            {p.unit} です
          </AlertTitle>
          <AlertDescription>棚の数と合っていないかもしれません。登録はできるので、あとで棚卸しで数を直してください。</AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={!valid}>
        {warn ? "このまま登録する" : "使った分を登録する"}
      </Button>
    </form>
  )
}
