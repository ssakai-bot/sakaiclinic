"use client"

import * as React from "react"
import { cn } from "cn"

import { AdminProductRow, RowCard } from "@/components/app/list-rows"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { TONE } from "@/components/app/wholesaler-tone"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useStore } from "@/lib/store/store"
import { buildByWholesaler } from "@/lib/view/catalog"

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })

/**
 * 上に卸業者の切り替え（横に等分した1本の帯。数を大きく、名前の前に卸の色の丸）。
 * 選んでいる卸は、その卸の色の淡い面と下の線で示す（発注済みのカードと同じ色）。
 * その下に、選んだ卸の物品を分類ごとに。行を押すと物品の詳細（そこから発注）
 */
export function ByWholesalerScreen() {
  const { state, me } = useStore()
  const { openDetail } = useSheets()
  const [selected, setSelected] = React.useState<string | null>(null)
  const view = React.useMemo(() => buildByWholesaler(state, selected, me.role), [state, selected, me.role])

  if (!view.current)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>卸業者が登録されていません</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )

  return (
    <>
      <ToggleGroup
        type="single"
        aria-label="卸業者"
        value={view.current}
        onValueChange={(v) => v && setSelected(v)}
        className="grid w-full auto-cols-[minmax(0,1fr)] grid-flow-col gap-1 rounded-xl bg-card p-1 ring-1 ring-foreground/10"
      >
        {view.wholesalers.map((w) => {
          const tone = TONE[w.tone]
          return (
            <ToggleGroupItem
              key={w.id}
              value={w.id}
              aria-label={`${w.name} ${w.count}品`}
              className={cn(
                "h-auto min-w-0 flex-col gap-1 rounded-lg border-b-3 border-transparent px-1 py-2 text-muted-foreground data-[state=on]:text-foreground",
                tone.selected
              )}
            >
              <span className="type-figure text-foreground">
                {w.count}
                <span className="type-label text-muted-foreground">品</span>
              </span>
              <span className="flex max-w-full min-w-0 items-center gap-1 text-xs font-bold">
                <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", tone.dot)} />
                <span className="truncate">{w.name}</span>
              </span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>

      {view.sections.length ? (
        view.sections.map((sec) => (
          <section key={sec.categoryId} className="flex flex-col gap-2">
            <SectionHead title={sec.category} note={`${sec.rows.length}品`} />
            <RowCard>
              {sec.rows.map((r) => (
                <AdminProductRow
                  key={r.product.id}
                  product={r.product}
                  description={r.spec || "—"}
                  onClick={() => openDetail(r.product.id)}
                  end={
                    view.showPrice ? (
                      <span className="type-num font-bold">{r.price != null ? yen.format(r.price) : "—"}</span>
                    ) : undefined
                  }
                />
              ))}
            </RowCard>
          </section>
        ))
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>この卸の物品はありません</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </>
  )
}
