"use client"

// 棚卸し（元のアプリの vStock と同じ流れ）。年に2回、棚の数を数えてアプリの数を直す。
// 分類を選び、数えた物だけ数を入れる（空欄の物は変わらない）。入れるとその場で「一致／+2／−1」を出す。
// 最後に「確定する」で、ずれた分を物品ごとに「棚卸し調整」として記録する（履歴から物品ごとに取り消せる）。
// 入れた数は分類を切り替えても残る（画面を離れると消える）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon, PackageIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { categoryIcon } from "@/components/app/category-icon"
import { CHIP, CHIP_ROW, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { ProductThumb } from "@/components/app/product-thumb"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { SidebarCaption, SidebarLayout } from "@/components/app/sidebar-layout"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useStore } from "@/lib/store/store"
import {
  buildStocktake,
  countOf,
  entryKey,
  isCounted,
  stocktakeChanges,
  type StocktakeItem,
} from "@/lib/view/stocktake"

export function StocktakeScreen() {
  const { state, addStocktake } = useStore()
  const { confirm, close } = useSheets()
  const cats = React.useMemo(() => buildStocktake(state), [state])
  const [catId, setCatId] = React.useState(() => cats[0]?.id ?? "")
  // 入れた数・日付（入力中は空にもなるので文字のまま）。置き場所の名前は entryKey
  const [entries, setEntries] = React.useState<Record<string, string>>({})

  const set = (key: string, value: string) => setEntries((e) => ({ ...e, [key]: value }))
  const cat = cats.find((c) => c.id === catId) ?? cats[0]
  const changes = stocktakeChanges(cats, entries)
  const counted = cats.reduce((n, c) => n + c.items.filter((i) => isCounted(i, entries)).length, 0)
  const changedProducts = new Set(changes.map((c) => c.pid)).size

  const submit = () => {
    if (!changes.length) {
      toast("アプリの数とのずれはありませんでした")
      setEntries({})
      return
    }
    confirm({
      title: "棚卸しを確定しますか",
      description: `ずれがあった ${changedProducts}品目を「棚卸し調整」として記録し、アプリの数を数えた数に直します。記録は履歴に残り、物品ごとに取り消せます。`,
      okLabel: "確定する",
      onOk: () => {
        close()
        const n = addStocktake(changes)
        setEntries({})
        toast(`${n}品目のずれを記録しました`)
      },
    })
  }

  // 入れた数と確定のボタン。スマホ・タブレットは画面の下に止め、PC はサイドバーの下
  const summary = (
    <div className="flex items-center justify-between gap-3">
      <p className="type-body" aria-live="polite">
        {counted ? (
          <>
            入力 <b className="type-num">{counted}</b>品 ・ ずれ{" "}
            <b className={cn("type-num", changedProducts && "text-status-warn")}>{changedProducts}</b>品
          </>
        ) : (
          <span className="text-muted-foreground">数えた物から入れてください</span>
        )}
      </p>
      <Button size="lg" disabled={!counted} onClick={submit}>
        <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} data-icon="inline-start" />
        確定する
      </Button>
    </div>
  )

  return (
    <SidebarLayout
      aside={
        <>
          <p className="type-caption px-1">
            年に2回の棚卸し用です。数えた物だけ、数を入れてください。空欄の物は変わりません。
          </p>
          <div className="flex min-w-0 flex-col gap-2">
            <SidebarCaption>分類</SidebarCaption>
            {/* 分類はどれか1つ（外せない）。右に「数えた数／全体」 */}
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="分類"
              value={cat?.id ?? ""}
              onValueChange={(v) => v && setCatId(v)}
              className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
            >
              {cats.map((c) => {
                const done = c.items.filter((i) => isCounted(i, entries)).length
                return (
                  <ToggleGroupItem key={c.id} value={c.id} className={cn(CHIP, CHIP_SIDEBAR)}>
                    <HugeiconsIcon icon={categoryIcon(c.id)} strokeWidth={2} data-icon="inline-start" />
                    {c.name}
                    <span className="type-num font-normal text-muted-foreground lg:ml-auto">
                      {done}/{c.items.length}
                    </span>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          </div>
          <div className="hidden lg:block">{summary}</div>
        </>
      }
    >
      {cat ? (
        <section className="flex flex-col gap-3">
          <SectionHead
            title={cat.name}
            note={`${cat.items.filter((i) => isCounted(i, entries)).length}/${cat.items.length}品 数えた`}
          />
          {cat.items.length ? (
            <Card size="sm" className="py-1">
              <ItemGroup className="gap-0 has-data-[size=sm]:gap-0">
                {cat.items.map((item, i) => (
                  <React.Fragment key={item.product.id}>
                    {i > 0 ? <ItemSeparator className="my-1" /> : null}
                    <StocktakeRow item={item} entries={entries} onChange={set} />
                  </React.Fragment>
                ))}
              </ItemGroup>
            </Card>
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />
                </EmptyMedia>
                <EmptyTitle>この分類の物品はありません</EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
        </section>
      ) : null}
      {/* スマホ・タブレット：画面の下に止める帯（iPhone のホームバーの分も空ける） */}
      <div className="sticky bottom-0 z-10 -mx-(--page-gap) -mb-[calc(var(--page-gap)*1.5+env(safe-area-inset-bottom))] border-t bg-background/95 px-(--page-gap) pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        {summary}
      </div>
    </SidebarLayout>
  )
}

/** 数えた数とアプリの数の差：一致（色なし）／増えた（緑）／減った（琥珀） */
function Diff({ value, app }: { value: string | undefined; app: number }) {
  const n = countOf(value)
  if (n == null) return <span className="w-12 shrink-0" aria-hidden="true" />
  const d = n - app
  return (
    <span
      className={cn(
        "type-num w-12 shrink-0 text-right text-sm font-bold",
        d === 0 ? "font-normal text-muted-foreground" : d > 0 ? "text-status-ok" : "text-status-warn"
      )}
    >
      {d === 0 ? "一致" : d > 0 ? `+${d}` : `−${-d}`}
    </span>
  )
}

/** 数を入れる欄（空のときはアプリの数を薄く出す） */
function CountInput({
  value,
  app,
  label,
  onChange,
}: {
  value: string | undefined
  app: number
  label: string
  onChange: (v: string) => void
}) {
  return (
    <Input
      type="number"
      inputMode="numeric"
      min={0}
      placeholder={String(app)}
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className="type-num w-20 shrink-0 text-right"
    />
  )
}

function StocktakeRow({
  item,
  entries,
  onChange,
}: {
  item: StocktakeItem
  entries: Record<string, string>
  onChange: (key: string, value: string) => void
}) {
  const pid = item.product.id
  const done = isCounted(item, entries)

  if (!item.track) {
    const key = entryKey.total(pid)
    return (
      <Item size="sm" className={cn(done && "bg-primary/5")}>
        <ItemMedia>
          <ProductThumb product={item.product} variant="row" />
        </ItemMedia>
        <ItemContent className="min-w-0">
          <ItemTitle className="max-w-full">
            <span className="min-w-0 truncate">{item.product.name}</span>
          </ItemTitle>
          <ItemDescription>
            アプリ <span className="type-num">{item.stock}</span>
            {item.unit}
          </ItemDescription>
        </ItemContent>
        <div className="flex shrink-0 items-center gap-2">
          <CountInput
            value={entries[key]}
            app={item.stock}
            label={`${item.product.name} 数えた数（${item.unit}）`}
            onChange={(v) => onChange(key, v)}
          />
          <Diff value={entries[key]} app={item.stock} />
        </div>
      </Item>
    )
  }

  // 期限を管理する物品：期限ごとに1行、その下に「別の期限が見つかった」
  const newQty = entryKey.newQty(pid)
  const newExp = entryKey.newExp(pid)
  return (
    <Item size="sm" className={cn("flex-col items-stretch", done && "bg-primary/5")}>
      <div className="flex items-center gap-2.5">
        <ItemMedia>
          <ProductThumb product={item.product} variant="row" />
        </ItemMedia>
        <ItemContent className="min-w-0">
          <ItemTitle className="max-w-full">
            <span className="min-w-0 truncate">{item.product.name}</span>
          </ItemTitle>
          <ItemDescription>期限ごとに数えます</ItemDescription>
        </ItemContent>
      </div>
      <div className="flex flex-col gap-2 pl-[4.625rem]">
        {item.lots.map((l) => {
          const key = entryKey.lot(l.lotId)
          return (
            <div key={l.lotId} className="flex items-center gap-2">
              <p className="type-body min-w-0 flex-1">
                <span className="type-num">{l.label}</span>
                <span className="type-caption block">
                  アプリ <span className="type-num">{l.qty}</span>
                  {item.unit}
                </span>
              </p>
              <CountInput
                value={entries[key]}
                app={l.qty}
                label={`${item.product.name} ${l.label} 数えた数`}
                onChange={(v) => onChange(key, v)}
              />
              <Diff value={entries[key]} app={l.qty} />
            </div>
          )
        })}
        <div className="flex flex-wrap items-center gap-2">
          <p className="type-body min-w-0 flex-1 basis-full sm:basis-auto">
            別の期限が見つかった
            <span className="type-caption block">日付と数を入れてください</span>
          </p>
          <Input
            type="date"
            aria-label={`${item.product.name} 見つかった期限`}
            value={entries[newExp] ?? ""}
            onChange={(e) => onChange(newExp, e.target.value)}
            className="type-num w-36 shrink-0"
          />
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="数"
            aria-label={`${item.product.name} その期限の数（${item.unit}）`}
            value={entries[newQty] ?? ""}
            onChange={(e) => onChange(newQty, e.target.value)}
            className="type-num w-20 shrink-0 text-right"
          />
          <span className="w-12 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </Item>
  )
}
