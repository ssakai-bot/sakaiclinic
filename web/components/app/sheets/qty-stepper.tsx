"use client"

// 数を決める入力（使った数・発注する数・届いた数で共通）。
// －・＋で1つずつ、数字を直接打ってもよい。スマホは数字のキーボード。入力中は空にもなるので文字のまま持つ
import { HugeiconsIcon } from "@hugeicons/react"
import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons"

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"

/** 入力の文字を数にする。1 以上の整数でなければ null */
export function parseQty(value: string): number | null {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) && n >= 1 ? n : null
}

export function QtyStepper({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (value: string) => void
}) {
  const n = parseQty(value)
  const step = (d: number) => onChange(String(Math.max(1, (n ?? 0) + d)))
  return (
    <InputGroup size="lg">
      <InputGroupAddon>
        <InputGroupButton size="icon-sm" aria-label="1つ減らす" onClick={() => step(-1)} disabled={n != null && n <= 1}>
          <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
        </InputGroupButton>
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={n == null}
        className="type-num text-center text-base font-bold"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="icon-sm" aria-label="1つ増やす" onClick={() => step(1)}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
