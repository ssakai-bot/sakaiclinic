"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { AdminProductRow, RowCard } from "@/components/app/list-rows"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { TONE } from "@/components/app/wholesaler-tone"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useStore } from "@/lib/store/store"
import { buildByWholesaler } from "@/lib/view/catalog"

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })

/** メーカー・分類の見出し。押すと、その物品が下に開く（もう一度押すと閉じる） */
function GroupHeader({
  name,
  count,
  open,
  onToggle,
}: {
  name: string
  count: number
  open: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="flex min-h-10 w-full items-center gap-3 rounded-lg bg-card px-3 py-1.5 text-left ring-1 ring-foreground/10 transition-colors hover:bg-muted"
    >
      <span className="min-w-0 flex-1 truncate font-bold">{name}</span>
      <span className="type-caption shrink-0">{count}品</span>
      <HugeiconsIcon
        icon={ArrowDown01Icon}
        strokeWidth={2}
        aria-hidden="true"
        className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
      />
    </button>
  )
}

/** 並べ方：メーカーごと（発注先リスト）か、分類ごとか */
type Grouping = "maker" | "category"

/**
 * 発注先リスト（卸ごとに、どのメーカーの何を買っているか）。現場看護師・在庫担当・管理者のだれでも見られる。単価は看護師には出さない。
 * 上に卸業者の切り替え（横に等分した1本の帯。数を大きく、名前の前に卸の色の丸）。
 * 選んでいる卸は、その卸の色の淡い面と下の線で示す（発注済みのカードと同じ色）。
 * その下に、選んだ卸の物品を分類ごとに。行を押すと物品の詳細（そこから発注）
 */
export function ByWholesalerScreen() {
  const { state, me } = useStore()
  const { openDetail } = useSheets()
  const [selected, setSelected] = React.useState<string | null>(null)
  const [grouping, setGrouping] = React.useState<Grouping>("maker")
  // 開いている見出し（卸・並べ方ごとに覚える。はじめは全部閉じておく）
  const [opened, setOpened] = React.useState<ReadonlySet<string>>(new Set())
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

      {/* 並べ方。メーカーごとが最初（この卸で、どのメーカーを買っているかが分かる） */}
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="並べ方"
        value={grouping}
        onValueChange={(v) => v && setGrouping(v as Grouping)}
        className="w-full"
      >
        <ToggleGroupItem value="maker" className="flex-1">
          メーカーごと（{view.makers.length}社）
        </ToggleGroupItem>
        <ToggleGroupItem value="category" className="flex-1">
          分類ごと
        </ToggleGroupItem>
      </ToggleGroup>

      {view.sections.length ? (
        // メーカーごとも分類ごとも、はじめは見出しだけ。押すと、その物品が下に開く（もう一度押すと閉じる）
        <div className="flex flex-col gap-1">
          {(grouping === "maker"
            ? view.makers.map((m) => ({ key: m.maker, title: m.maker, rows: m.rows, showMaker: false }))
            : view.sections.map((sec) => ({ key: sec.categoryId, title: sec.category, rows: sec.rows, showMaker: true }))
          ).map((g) => {
            const id = `${view.current}:${grouping}:${g.key}`
            const open = opened.has(id)
            return (
              <section key={id} className="flex flex-col gap-1.5">
                <GroupHeader
                  name={g.title}
                  count={g.rows.length}
                  open={open}
                  onToggle={() =>
                    setOpened((prev) => {
                      const next = new Set(prev)
                      if (!next.delete(id)) next.add(id)
                      return next
                    })
                  }
                />
                {open ? (
                  <RowCard>
                    {g.rows.map((r) => (
                      <AdminProductRow
                        key={r.product.id}
                        product={r.product}
                        // メーカーごとの並びではメーカーは見出しにあるので、規格だけ。分類ごとの並びではメーカーも添える
                        description={[g.showMaker ? r.maker : "", r.spec].filter(Boolean).join("・") || "—"}
                        onClick={() => openDetail(r.product.id)}
                        end={
                          view.showPrice ? (
                            <span className="type-num font-bold">{r.price != null ? yen.format(r.price) : "—"}</span>
                          ) : undefined
                        }
                      />
                    ))}
                  </RowCard>
                ) : null}
              </section>
            )
          })}
        </div>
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
