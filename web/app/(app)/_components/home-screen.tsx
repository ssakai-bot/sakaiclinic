"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  DeliveryTruck01Icon,
  PackageReceiveIcon,
  QrCodeIcon,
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
import { Button } from "@/components/ui/button"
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
import { useSheets } from "@/components/app/sheets/sheets-context"
import { useStore } from "@/lib/store/store"
import { buildHomeView, type ProductTile } from "@/lib/view/home"

import { HOME_SEARCH_ID, useHomeSearch } from "./home-search"

type Panel = "low" | "ord" | "exp"

/** 要約タブの中身。選んでいない物は隠し、PC（タブが無い）では全部出す */
const PANEL =
  "flex flex-col gap-3 data-[state=inactive]:hidden lg:data-[state=inactive]:flex"

/** PC（タブが無い幅）だけで見せる */
const PC_ONLY = "hidden lg:flex"

/**
 * 区切りの見出し（左に題、右に短い補足）。検索結果と、PC の3つの区切り
 * （PC は要約タブが無いので、何の一覧かを見出しで示す。スマホ・タブレットはタブが見出しの代わりなので出さない）
 */
function SectionHead({ title, note, className }: { title: string; note?: string; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3 px-1", className)}>
      <h2 className="type-section">{title}</h2>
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
  const { openDetail } = useSheets()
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
            onClick={() => openDetail(p.id)}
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

/** 要約のタブの中身：数と短い名前。選んでいないタブの数は本文の色（黒）、選んでいるタブは数も名前も primary（緑） */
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
    // 選んでいるタブ：数と名前を primary（緑）・名前を太字にし、白い面に薄い影と緑の細い線で浮かせる
    <TabsTrigger
      value={value}
      // キーボードで選んだときの枠は、既定の3重（灰色の太い輪＋線＋外線）だと選択中の緑の輪と重なって太く見えるので、2px の輪1本だけにする
      className="group/summary h-auto flex-col gap-0.5 py-2 data-active:shadow-sm data-active:ring-1 data-active:ring-primary/40 focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
    >
      <span className="type-figure text-foreground group-data-[state=active]/summary:text-primary">
        {count}
        <span className="type-label">{unit}</span>
      </span>
      <span className="group-data-[state=active]/summary:font-bold group-data-[state=active]/summary:text-primary">
        {label}
      </span>
    </TabsTrigger>
  )
}

/** now：ページを開いた時刻（ISO）。「今日」「あと○日」の基準 */
export function HomeScreen({ now }: { now: string }) {
  const { state, me } = useStore()
  const { openPickForReceive } = useSheets()
  // 使った・発注などでデータが変わるたびに作り直す
  const view = React.useMemo(() => buildHomeView(state, new Date(now)), [state, now])
  const [panel, setPanel] = React.useState<Panel>("low")
  const { open: searchOpen, query, setQuery, inputRef } = useHomeSearch()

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
      {/* スマホはふだん隠し、帯の虫眼鏡ボタンで出す。タブレット・PC はいつも出す。
          幅は下の列にそろえる：タブレットは本文いっぱい、PC は左の列（少ない物、3:2 の 3）と同じ幅 */}
      <form
        id={HOME_SEARCH_ID}
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className={cn("md:block lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-(--page-gap)", !searchOpen && "hidden")}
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
            ref={inputRef}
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
            {/* 物品のQRを読んで「使った」を登録する入口。検索欄の中にアイコンだけで小さく置く */}
            <InputGroupButton
              size="icon-sm"
              aria-label="QRを読む"
              onClick={() => notYet("QRを読む")}
            >
              {/* 左の虫眼鏡（大きい検索欄で 18px）と同じ大きさ */}
              <HugeiconsIcon icon={QrCodeIcon} strokeWidth={2} className="size-4.5" />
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
        // PC（1024px〜）：タブを消して3つを同時に出す。上の行は左に「定数以下」、右に「発注済み」（3:2）、
        // その下の行に「期限間近」を全幅で（行は横に2〜3列並べる）。それぞれに見出しを付ける。
        // 3つとも常に描いておき（forceMount）、選んでいない物は PC 以外で隠す
        <Tabs
          value={panel}
          onValueChange={(v) => setPanel(v as Panel)}
          className="gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-(--page-gap)"
        >
          {/* タブの間を少し空け、載せたときの薄い面が隣の（選んでいる）タブにくっつかないようにする */}
          <TabsList className="grid w-full grid-cols-3 gap-1 group-data-horizontal/tabs:h-auto lg:hidden">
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
            className={cn(PANEL, "lg:col-start-1 lg:row-start-1")}
          >
            <SectionHead title="定数以下" note={`${view.low.length}品`} className={PC_ONLY} />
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
            <SectionHead title="発注済み" note={`${view.orderedCount}件`} className={PC_ONLY} />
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
            {view.delivered.length ? (
              <DeliveredList rows={view.delivered} />
            ) : (
              <EmptyState
                icon={DeliveryTruck01Icon}
                title="納品済みの物はありません"
              />
            )}
            {/* 発注していない物（サンプルなど）が届いたとき。現場看護師は入荷を登録しない。
                色は詳細の「入荷を登録」と同じ（緑の淡い面＝在庫が増える） */}
            {me.role === "staff" ? null : (
              <Button variant="receive" size="lg" className="w-full" onClick={openPickForReceive}>
                <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
                発注によらない入荷を登録（サンプルなど）
              </Button>
            )}
          </TabsContent>

          <TabsContent
            value="exp"
            forceMount
            className={cn(PANEL, "lg:col-span-2 lg:row-start-2")}
          >
            <SectionHead title="期限間近" note={`${view.expiring.length}件`} className={PC_ONLY} />
            {view.expiring.length ? (
              <ExpiringList rows={view.expiring} wide />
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
