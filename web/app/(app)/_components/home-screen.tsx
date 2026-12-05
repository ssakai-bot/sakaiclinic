"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  DeliveryTruck01Icon,
  QrCode01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { notYet } from "@/components/app/not-yet"
import {
  DeliveredList,
  ExpiringList,
  OrderedGroupCard,
} from "@/components/app/order-lists"
import { ProductThumb } from "@/components/app/product-thumb"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { HomeView, ProductTile } from "@/lib/view/home"

type Panel = "low" | "ord" | "exp"

/** 要約タブの中身。選んでいない物は隠し、PC（タブが無い）では全部出す */
const PANEL =
  "flex flex-col gap-3 data-[state=inactive]:hidden lg:data-[state=inactive]:flex"

/**
 * 区切りの見出し（左に題、右に短い補足）。
 * count は PC だけ題の横に出す（スマホ・タブレットは上の要約タブに数が出ているので）
 */
function SectionHead({
  title,
  note,
  count,
}: {
  title: string
  note?: string
  count?: string
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1">
      <h2 className="type-section">
        {title}
        {count ? <span className="ml-2 hidden lg:inline">{count}</span> : null}
      </h2>
      {note ? <p className="type-caption">{note}</p> : null}
    </div>
  )
}

/**
 * 写真の枠を並べる。押すと物品の詳細。
 * 列の数：スマホ 3／タブレット 5／PC は左の段（幅の 3/5）で 4、とても広い画面（1536px〜）で 5。
 * wide＝検索結果など画面の幅いっぱいに出すとき（PC で 6）
 */
function TileGrid({
  items,
  showLow,
  wide,
}: {
  items: ProductTile[]
  showLow?: boolean
  wide?: boolean
}) {
  return (
    <ul
      className={cn(
        "grid grid-cols-3 gap-2 md:grid-cols-5 md:gap-3",
        wide ? "lg:grid-cols-6" : "lg:grid-cols-4 2xl:grid-cols-5"
      )}
    >
      {items.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            aria-label={p.low && showLow ? `${p.name}（少ない）` : p.name}
            onClick={() => notYet("物品の詳細")}
            className="group/tile block w-full rounded-lg transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[0.97]"
          >
            <ProductThumb product={p} variant="tile" showLow={showLow} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: typeof Search01Icon
  title: string
  description?: string
}) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description ? (
          <EmptyDescription>{description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
    </Empty>
  )
}

/** 要約のタブの中身：数と短い名前。数は選んでいないタブでも本文の色（黒）で、はっきり読めるように */
function SummaryTrigger({
  value,
  count,
  unit,
  label,
}: {
  value: Panel
  count: number
  unit: string
  label: string
}) {
  return (
    <TabsTrigger value={value} className="h-auto flex-col gap-0.5 py-2">
      <span className="type-figure text-foreground">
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
    () =>
      q
        ? view.search
            .filter((p) => p.haystack.includes(q))
            .sort((a, b) => Number(b.low) - Number(a.low))
        : [],
    [q, view.search]
  )

  return (
    <>
      {/* 広い画面で検索欄が横に伸びすぎないよう、タブレット・PC は 576px まで */}
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="md:max-w-xl"
      >
        <InputGroup size="lg">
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
          <InputGroupAddon align="inline-end">
            {query ? (
              <InputGroupButton
                size="icon-xs"
                aria-label="検索の文字を消す"
                onClick={() => setQuery("")}
              >
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </InputGroupButton>
            ) : null}
            {/* 物品のQRを読んで「使った」を登録する入口。検索欄の中に小さく置く */}
            <InputGroupButton
              size="sm"
              aria-label="QRを読む"
              onClick={() => notYet("QRを読む")}
            >
              <HugeiconsIcon
                icon={QrCode01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              QR
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>

      {q ? (
        <section className="flex flex-col gap-3" aria-live="polite">
          <SectionHead title="探した結果" note={`${results.length}品`} />
          {results.length ? (
            <TileGrid items={results} showLow wide />
          ) : (
            <EmptyState
              icon={Search01Icon}
              title="見つかりませんでした"
              description="品名の一部（例：「シリンジ」）で探してみてください"
            />
          )}
        </section>
      ) : (
        // スマホ・タブレット：上の要約タブで3つを切り替える。
        // PC（1024px〜）：タブを消して、左に「少ない物」、右に「発注済み」「期限間近」を同時に出す。
        // 3つとも常に描いておき（forceMount）、選んでいない物は PC 以外で隠す
        <Tabs
          value={panel}
          onValueChange={(v) => setPanel(v as Panel)}
          className="gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-8"
        >
          <TabsList className="grid w-full grid-cols-3 group-data-horizontal/tabs:h-auto lg:hidden">
            <SummaryTrigger
              value="low"
              count={view.low.length}
              unit="品"
              label="定数以下"
            />
            <SummaryTrigger
              value="ord"
              count={view.orderedCount}
              unit="件"
              label="発注済み"
            />
            <SummaryTrigger
              value="exp"
              count={view.expiring.length}
              unit="件"
              label="期限間近"
            />
          </TabsList>

          <TabsContent
            value="low"
            forceMount
            className={cn(PANEL, "lg:col-start-1 lg:row-span-2 lg:row-start-1")}
          >
            <SectionHead title="少ない物" count={`${view.low.length}品`} />
            {view.low.length ? (
              <TileGrid items={view.low} />
            ) : (
              <EmptyState
                icon={CheckmarkCircle02Icon}
                title="少ない物はありません"
              />
            )}
          </TabsContent>

          <TabsContent
            value="ord"
            forceMount
            className={cn(PANEL, "lg:col-start-2 lg:row-start-1")}
          >
            <SectionHead
              title="発注済み（未納品）"
              count={`${view.orderedCount}件`}
            />
            {view.ordered.length ? (
              view.ordered.map((g) => (
                <OrderedGroupCard key={g.wholesalerId} group={g} />
              ))
            ) : (
              <EmptyState
                icon={DeliveryTruck01Icon}
                title="発注済みの物はありません"
                description="発注すると、届くまでここに出ます。"
              />
            )}
            <SectionHead title={`納品済み（直近${view.recentDays}日）`} />
            {view.delivered.length ? (
              <DeliveredList rows={view.delivered} />
            ) : (
              <EmptyState
                icon={DeliveryTruck01Icon}
                title="納品済みの物はありません"
              />
            )}
          </TabsContent>

          <TabsContent
            value="exp"
            forceMount
            className={cn(PANEL, "lg:col-start-2 lg:row-start-2")}
          >
            <SectionHead
              title={`使用期限が${view.expiryDays}日以内`}
              count={`${view.expiring.length}件`}
            />
            {view.expiring.length ? (
              <ExpiringList rows={view.expiring} />
            ) : (
              <EmptyState
                icon={CheckmarkCircle02Icon}
                title="期限が近い物はありません"
              />
            )}
          </TabsContent>
        </Tabs>
      )}
    </>
  )
}
