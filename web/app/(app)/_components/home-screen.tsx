"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  DeliveryTruck01Icon,
  FilterIcon,
  PackageReceiveIcon,
  QrCodeIcon,
  Search01Icon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { categoryIcon } from "@/components/app/category-icon"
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { useStore } from "@/lib/store/store"
import { buildHomeView, type CategoryChip, type ProductTile, type SearchItem } from "@/lib/view/home"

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

/**
 * 検索欄の下の分類の札（元のアプリの「すべて・お気に入り・分類」）。いくつでも選べる。
 * 「すべて」は使っている物品を全部出す札なので、選ぶとほかの札を外し、ほかを選ぶと「すべて」を外す。
 * スマホは横に流して1行、タブレット・PC は折り返して全部見せる
 */
function CategoryChips({
  categories,
  value,
  onChange,
}: {
  categories: CategoryChip[]
  value: string[]
  onChange: (v: string[]) => void
}) {
  // すべて＝文字だけ、お気に入り＝★だけ（名前は読み上げ用の aria-label に残す）、分類＝アイコン＋名前
  const chips: { id: string; name: string; icon: typeof StarIcon | null; iconOnly?: boolean }[] = [
    { id: "all", name: "すべて", icon: null },
    { id: "fav", name: "お気に入り", icon: StarIcon, iconOnly: true },
    ...categories.map((c) => ({ ...c, icon: categoryIcon(c.id) })),
  ]
  return (
    <ToggleGroup
      type="multiple"
      variant="outline"
      aria-label="分類で絞り込み"
      value={value}
      onValueChange={(next) => {
        const added = next.find((k) => !value.includes(k))
        onChange(added === "all" ? ["all"] : next.filter((k) => k !== "all"))
      }}
      // 横に流すとき、端の札がページの余白で切れて見えるよう、左右にはみ出させる
      className="-mx-(--page-gap) w-auto flex-nowrap overflow-x-auto px-(--page-gap) py-0.5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
    >
      {chips.map((c) => (
        <ToggleGroupItem
          key={c.id}
          value={c.id}
          aria-label={c.name}
          className="h-8 rounded-full bg-card px-3 text-sm data-[state=on]:border-primary/40 data-[state=on]:bg-primary/10 data-[state=on]:font-bold data-[state=on]:text-primary"
        >
          {c.icon ? (
            <HugeiconsIcon
              icon={c.icon}
              strokeWidth={2}
              data-icon={c.iconOnly ? undefined : "inline-start"}
              className={cn(c.id === "fav" && "group-data-[state=on]/toggle:fill-current")}
            />
          ) : null}
          {c.iconOnly ? null : c.name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/**
 * 検索の文字・分類の札で探した結果。少ない物を先に。
 * 文字を入れていないで「すべて」か札を2つ以上選んだときは、「少ない物」と分類ごとの見出しで分ける（元のアプリと同じ）
 */
function FilteredResults({
  items,
  categories,
  query,
  cats,
}: {
  items: SearchItem[]
  categories: CategoryChip[]
  query: string
  cats: string[]
}) {
  const results = React.useMemo(() => {
    const all = cats.length === 0 || cats.includes("all")
    return items
      .filter((p) => all || cats.some((k) => (k === "fav" ? p.fav : p.cat === k)))
      .filter((p) => !query || p.haystack.includes(query))
      .sort((a, b) => Number(b.low) - Number(a.low))
  }, [items, query, cats])

  const chipName = (k: string) =>
    k === "all" ? "すべての物品" : k === "fav" ? "お気に入り" : (categories.find((c) => c.id === k)?.name ?? "")
  const title = query ? "探した結果" : cats.length === 1 ? chipName(cats[0]) : "絞り込みの結果"
  const grouped = !query && (cats.includes("all") || cats.length > 1)
  const groups = grouped
    ? [
        { key: "low", name: "少ない物", rows: results.filter((p) => p.low) },
        ...categories.map((c) => ({ key: c.id, name: c.name, rows: results.filter((p) => !p.low && p.cat === c.id) })),
      ].filter((g) => g.rows.length)
    : []
  const onlyFav = !query && cats.length === 1 && cats[0] === "fav"

  return (
    <section className="flex flex-col gap-3" aria-live="polite">
      <SectionHead title={title} note={`${results.length}品`} />
      {!results.length ? (
        query ? (
          <EmptyState icon={Search01Icon} title="見つかりませんでした" description="品名の一部（例：「シリンジ」）で探してみてください" />
        ) : onlyFav ? (
          <EmptyState icon={StarIcon} title="お気に入りはまだありません" description="物品の詳細の ★ から入れられます" />
        ) : (
          <EmptyState icon={FilterIcon} title="該当する物はありません" />
        )
      ) : grouped ? (
        groups.map((g) => (
          <div key={g.key} className="flex flex-col gap-2">
            <h3 className={cn("type-body px-1 text-muted-foreground", g.key === "low" && "text-status-low")}>{g.name}</h3>
            <TileGrid items={g.rows} showLow wide />
          </div>
        ))
      ) : (
        <TileGrid items={results} showLow wide />
      )}
    </section>
  )
}

/** now：ページを開いた時刻（ISO）。「今日」「あと○日」の基準 */
export function HomeScreen({ now }: { now: string }) {
  const { state, me } = useStore()
  const { openPickForReceive } = useSheets()
  // 使った・発注などでデータが変わるたびに作り直す
  const view = React.useMemo(() => buildHomeView(state, new Date(now)), [state, now])
  const [panel, setPanel] = React.useState<Panel>("low")
  const { open: searchOpen, query, setQuery, cats, setCats, inputRef } = useHomeSearch()

  // 検索の文字を入れるか分類の札を選んだら、少ない物だけでなく、使っている物品すべてから探す
  const q = query.trim().toLowerCase()
  const filtering = q !== "" || cats.length > 0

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
        <div className="flex min-w-0 flex-col gap-2">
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
          <CategoryChips categories={view.categories} value={cats} onChange={setCats} />
        </div>
      </form>

      {filtering ? (
        <FilteredResults items={view.search} categories={view.categories} query={q} cats={cats} />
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
