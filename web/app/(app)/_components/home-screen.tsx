"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, CheckmarkCircle02Icon, DeliveryTruck01Icon, QrCode01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { notYet } from "@/components/app/not-yet"
import { DeliveredList, ExpiringList, OrderedGroupCard } from "@/components/app/order-lists"
import { ProductThumb } from "@/components/app/product-thumb"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { HomeView, ProductTile } from "@/lib/view/home"

type Panel = "low" | "ord" | "exp"

/** 区切りの見出し（左に題、右に短い補足） */
function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1">
      <h2 className="type-section">{title}</h2>
      {note ? <p className="type-caption">{note}</p> : null}
    </div>
  )
}

/** 写真の枠を3列に並べる。押すと物品の詳細 */
function TileGrid({ items, showLow }: { items: ProductTile[]; showLow?: boolean }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {items.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            aria-label={p.low && showLow ? `${p.name}（少ない）` : p.name}
            onClick={() => notYet("物品の詳細")}
            className="block w-full rounded-lg outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[0.97]"
          >
            <ProductThumb product={p} variant="tile" showLow={showLow} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function EmptyState({ icon, title, description }: { icon: typeof Search01Icon; title: string; description?: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description ? <EmptyDescription>{description}</EmptyDescription> : null}
      </EmptyHeader>
    </Empty>
  )
}

/** 要約のタブの中身：数（状態の色）と短い名前。数は色だけでなく名前でも区別する */
function SummaryTrigger({ value, count, unit, label, tone }: { value: Panel; count: number; unit: string; label: string; tone: string }) {
  return (
    <TabsTrigger value={value} className="h-auto flex-col gap-0.5 py-2">
      <span className={cn("type-figure", tone)}>
        {count}
        <span className="type-label">{unit}</span>
      </span>
      <span>{label}</span>
    </TabsTrigger>
  )
}

export function HomeScreen({ view }: { view: HomeView }) {
  const [panel, setPanel] = React.useState<Panel>("low")
  const [query, setQuery] = React.useState("")

  const q = query.trim().toLowerCase()
  // 検索の文字を入れたら、少ない物だけでなく、使っている物品すべてから探す。少ない物を先に
  const results = React.useMemo(
    () => (q ? view.search.filter((p) => p.haystack.includes(q)).sort((a, b) => Number(b.low) - Number(a.low)) : []),
    [q, view.search]
  )

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="type-title">今日の在庫</h1>
          <p className="type-caption">{view.today}</p>
        </div>
        <Button size="lg" onClick={() => notYet("QRを読む")}>
          <HugeiconsIcon icon={QrCode01Icon} strokeWidth={2} data-icon="inline-start" />
          QRを読む
        </Button>
      </div>

      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <InputGroup>
          <InputGroupAddon>
            <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            enterKeyHint="search"
            placeholder="品名・メーカー・JANで探す"
            aria-label="物品を探す"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="検索の文字を消す" onClick={() => setQuery("")}>
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </form>

      {q ? (
        <section className="flex flex-col gap-3" aria-live="polite">
          <SectionHead title="探した結果" note={`${results.length}品`} />
          {results.length ? (
            <TileGrid items={results} showLow />
          ) : (
            <EmptyState icon={Search01Icon} title="見つかりませんでした" description="品名の一部（例：「シリンジ」）で探してみてください" />
          )}
        </section>
      ) : (
        <Tabs value={panel} onValueChange={(v) => setPanel(v as Panel)} className="gap-4">
          <TabsList className="grid w-full grid-cols-3 group-data-horizontal/tabs:h-auto">
            <SummaryTrigger value="low" count={view.low.length} unit="品" label="定数以下" tone="text-status-low" />
            <SummaryTrigger value="ord" count={view.orderedCount} unit="件" label="発注済み" tone="text-status-req" />
            <SummaryTrigger value="exp" count={view.expiring.length} unit="件" label="期限間近" tone="text-status-warn" />
          </TabsList>

          <TabsContent value="low" className="flex flex-col gap-3">
            <SectionHead title="少ない物" note="まだ発注していない物です" />
            {view.low.length ? (
              <TileGrid items={view.low} />
            ) : (
              <EmptyState icon={CheckmarkCircle02Icon} title="少ない物はありません" />
            )}
          </TabsContent>

          <TabsContent value="ord" className="flex flex-col gap-3">
            <SectionHead title="発注済み（未納品）" />
            {view.ordered.length ? (
              view.ordered.map((g) => <OrderedGroupCard key={g.wholesalerId} group={g} />)
            ) : (
              <EmptyState icon={DeliveryTruck01Icon} title="発注済みの物はありません" description="発注すると、届くまでここに出ます。" />
            )}
            <SectionHead title={`納品済み（直近${view.recentDays}日）`} />
            {view.delivered.length ? (
              <DeliveredList rows={view.delivered} />
            ) : (
              <EmptyState icon={DeliveryTruck01Icon} title="納品済みの物はありません" />
            )}
          </TabsContent>

          <TabsContent value="exp" className="flex flex-col gap-3">
            <SectionHead title={`使用期限が${view.expiryDays}日以内`} note="先に使う物です" />
            {view.expiring.length ? (
              <ExpiringList rows={view.expiring} />
            ) : (
              <EmptyState icon={CheckmarkCircle02Icon} title="期限が近い物はありません" />
            )}
          </TabsContent>
        </Tabs>
      )}
    </>
  )
}
