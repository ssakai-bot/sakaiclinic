"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  DeliveryTruck01Icon,
  FilterIcon,
  Invoice01Icon,
  PackageReceiveIcon,
  QrCodeIcon,
  Search01Icon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { cn } from "cn"

import { categoryIcon } from "@/components/app/category-icon"
import { QrScanner } from "@/components/app/qr-scanner"
import {
  DeliveredList,
  ExpiringList,
  OrderedGroupCard,
  RECEIVE_ROW_TONE,
} from "@/components/app/order-lists"
import { OrderReminder } from "@/components/app/order-reminder"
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
import { useNow } from "@/hooks/use-now"
import { useStore } from "@/lib/store/store"
import { buildHomeView, type CategoryChip, type ProductTile, type SearchItem } from "@/lib/view/home"

import { HOME_SEARCH_ID, useHomeSearch } from "./home-search"

type Panel = "low" | "ord" | "exp"

/** 要約タブの中身。選んでいない物は隠す（PC も同じ。サイドバーの要約で切り替える） */
const PANEL = "flex flex-col gap-3 data-[state=inactive]:hidden"

/** PC（要約がサイドバーに移る幅）だけで見せる */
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
 * 列の数：スマホ 3／タブレット 5／PC（サイドバーの右の本文）は 5、1280px〜 6、1536px〜 7
 */
export function TileGrid({ items, showLow }: { items: ProductTile[]; showLow?: boolean }) {
  const { openDetail } = useSheets()
  return (
    <ul className="grid grid-cols-3 gap-2 md:grid-cols-5 md:gap-3 xl:grid-cols-6 2xl:grid-cols-7">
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
  onClick,
}: {
  value: Panel
  count: number
  unit: string
  label: string
  /** 押したときにすること（シンプル表示の「物品」：検索欄を開く・もう一度押すと閉じる） */
  onClick?: () => void
}) {
  return (
    // 選んでいるタブ：数と名前を primary（緑）・名前を太字にし、白い面に薄い影と緑の細い線で浮かせる
    <TabsTrigger
      value={value}
      onClick={onClick}
      // キーボードで選んだときの枠は、既定の3重（灰色の太い輪＋線＋外線）だと選択中の緑の輪と重なって太く見えるので、2px の輪1本だけにする
      // PC のサイドバーでは横長の1行（左に名前、右に数）。選んでいる行は分類の札と同じ primary の淡い面
      className="group/summary h-auto flex-col gap-0.5 py-2 data-active:shadow-sm data-active:ring-1 data-active:ring-primary/40 focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none lg:flex-row-reverse lg:items-baseline lg:justify-between lg:px-3 lg:hover:bg-muted lg:data-active:bg-primary/10 lg:data-active:shadow-none"
    >
      {/* PC のサイドバーでは数を小さく・細く（太い 28px のままだと一覧の中で目立ちすぎる） */}
      <span className="type-figure text-foreground group-data-[state=active]/summary:text-primary lg:text-xl lg:font-semibold">
        {count}
        <span className="type-label">{unit}</span>
      </span>
      <span className="group-data-[state=active]/summary:font-bold group-data-[state=active]/summary:text-primary lg:text-sm">
        {label}
      </span>
    </TabsTrigger>
  )
}

/**
 * 検索欄の下の分類の札（お気に入り・分類）。いくつでも選べる。
 * 「すべて」の札は置かない：何も選んでいないときが「すべて」（検索の文字はすべての物品から探す）。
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
  // お気に入り＝★だけ（名前は読み上げ用の aria-label に残す）、分類＝アイコン＋名前
  const chips: { id: string; name: string; icon: typeof StarIcon; iconOnly?: boolean }[] = [
    { id: "fav", name: "お気に入り", icon: StarIcon, iconOnly: true },
    ...categories.map((c) => ({ ...c, icon: categoryIcon(c.id) })),
  ]
  return (
    <ToggleGroup
      type="multiple"
      variant="outline"
      aria-label="分類で絞り込み"
      value={value}
      onValueChange={onChange}
      // 横に流す範囲は本文の幅のまま（ページの余白にははみ出さない。ほかのまとまりと左右をそろえる）
      // PC のサイドバーでは縦の一覧（左にアイコン、右に名前。★にも名前を出す）
      className="w-full flex-nowrap overflow-x-auto py-0.5 [scrollbar-width:none] md:flex-wrap lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible"
    >
      {chips.map((c) => (
        <ToggleGroupItem
          key={c.id}
          value={c.id}
          aria-label={c.name}
          className={cn(
            "h-8 rounded-full bg-card px-3 text-sm data-[state=on]:border-primary/40 data-[state=on]:bg-primary/10 data-[state=on]:font-bold data-[state=on]:text-primary",
            "lg:h-9 lg:w-full lg:justify-start lg:rounded-md lg:border-transparent lg:bg-transparent lg:px-3 lg:font-normal lg:data-[state=on]:border-transparent lg:data-[state=on]:bg-primary/10 lg:data-[state=on]:font-semibold",
            // ★の札はスマホ・タブレットでは正円（外枠はほかの札と同じ）。タッチでは他の札と同じ 44px の円になる
            c.iconOnly && "max-lg:size-8 max-lg:px-0",
            // PC の縦の一覧では★もほかの札のアイコンと同じ左の位置に（ほかの札は data-icon で左の余白が 6px になっている）
            c.iconOnly && "lg:pl-1.5"
          )}
        >
          <HugeiconsIcon
            icon={c.icon}
            strokeWidth={2}
            data-icon={c.iconOnly ? undefined : "inline-start"}
            className={cn(c.id === "fav" && "group-data-[state=on]/toggle:fill-current")}
          />
          {c.iconOnly ? <span className="hidden lg:inline">{c.name}</span> : c.name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/**
 * 検索の文字・分類の札で探した結果。少ない物を先に。
 * 文字を入れていないで札を2つ以上選んだときは、分類ごとの見出しで分け、それぞれの中で少ない物を先に。
 * （少ない物を分類をまたいで一番上に集めると、すぐ下の分類の見出しの物に見えてしまうので、分類の中で並べる）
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
    const all = cats.length === 0
    return items
      .filter((p) => all || cats.some((k) => (k === "fav" ? p.fav : p.cat === k)))
      .filter((p) => !query || p.haystack.includes(query))
      .sort((a, b) => Number(b.low) - Number(a.low))
  }, [items, query, cats])

  const chipName = (k: string) =>
    k === "fav" ? "お気に入り" : (categories.find((c) => c.id === k)?.name ?? "")
  const title = query ? "探した結果" : cats.length === 1 ? chipName(cats[0]) : "絞り込みの結果"
  const grouped = !query && cats.length > 1
  const groups = grouped
    ? categories
        .map((c) => ({ key: c.id, name: c.name, rows: results.filter((p) => p.cat === c.id) }))
        .filter((g) => g.rows.length)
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
            <h3 className="type-body px-1 text-muted-foreground">{g.name}</h3>
            <TileGrid items={g.rows} showLow />
          </div>
        ))
      ) : (
        <TileGrid items={results} showLow />
      )}
    </section>
  )
}

/** シンプル表示の「物品」：使っている物品すべてを、分類ごとの見出しで並べる（元のアプリの「物品を選んで発注」） */
function AllByCategory({ items, categories }: { items: SearchItem[]; categories: CategoryChip[] }) {
  return (
    <>
      {categories.map((c) => {
        const rows = items.filter((p) => p.cat === c.id)
        return rows.length ? (
          <div key={c.id} className="flex flex-col gap-2">
            <h3 className="type-body px-1 text-muted-foreground">{c.name}</h3>
            <TileGrid items={rows} />
          </div>
        ) : null
      })}
    </>
  )
}

export function HomeScreen() {
  const { state, me } = useStore()
  // ページを開いた時刻（ISO）。「今日」「あと○日」の基準
  const now = useNow()
  const { openPickForReceive } = useSheets()
  // 使った・発注などでデータが変わるたびに作り直す
  const view = React.useMemo(() => buildHomeView(state, new Date(now)), [state, now])
  const [panel, setPanel] = React.useState<Panel>("low")
  const [scanOpen, setScanOpen] = React.useState(false)
  const { open: searchOpen, query, setQuery, cats, setCats, inputRef, toggle: toggleSearch } = useHomeSearch()
  // シンプル表示（管理 > 設定）：要約は「物品・発注中・期限間近」。在庫の数・定数・QR（使った）は出さない
  const simple = view.simple

  // 検索の文字を入れるか分類の札を選んだら、少ない物だけでなく、使っている物品すべてから探す
  const q = query.trim().toLowerCase()
  const filtering = q !== "" || cats.length > 0

  // 要約（定数以下・発注済み・期限間近）を選んだら、検索の文字と分類の札は外して、その一覧に戻す
  const showPanel = (v: string) => {
    setPanel(v as Panel)
    setQuery("")
    setCats([])
  }

  return (
    // スマホ・タブレット：上から 検索欄・分類の札（スマホは虫眼鏡で出す）→ 要約タブ → 選んだ一覧（または探した結果）。
    // PC（1024px〜）：左に止めた細いサイドバー（要約 → 分類）、右の本文は1列で、上に検索欄、その下に選んだ一覧1つ（または探した結果）だけ。
    // 検索欄の幅は本文（一覧）にそろえる
    // 探しているあいだは要約のどれも選ばない（value=""）。要約を押すと探すのをやめてその一覧へ
    <Tabs
      value={filtering ? "" : panel}
      onValueChange={showPanel}
      className="gap-(--page-gap) lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start"
    >
      {/* 検索欄。スマホはふだん隠し、帯の虫眼鏡ボタンで出す。タブレット・PC はいつも出す */}
      <form
        id={HOME_SEARCH_ID}
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className={cn(
          // スマホ・タブレットでは、すぐ下の分類の札との間を 8px に（ほかのまとまりの間は --page-gap）
          "md:block max-lg:-mb-[calc(var(--page-gap)-0.5rem)] lg:col-start-2 lg:row-start-1",
          !searchOpen && "hidden"
        )}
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
              <InputGroupButton size="icon-xs" aria-label="検索の文字を消す" onClick={() => setQuery("")}>
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </InputGroupButton>
            ) : null}
            {/* 物品のQRを読んで「使った」を登録する入口。検索欄の中にアイコンだけで小さく置く。
                シンプル表示は「使った」を登録しないので出さない */}
            {simple ? null : (
              <InputGroupButton size="icon-sm" aria-label="QRを読む" onClick={() => setScanOpen(true)}>
                {/* 左の虫眼鏡（大きい検索欄で 18px）と同じ大きさ */}
                <HugeiconsIcon icon={QrCodeIcon} strokeWidth={2} className="size-4.5" />
              </InputGroupButton>
            )}
          </InputGroupAddon>
        </InputGroup>
      </form>
      <QrScanner open={scanOpen} onOpenChange={setScanOpen} />

      {/* サイドバー（PC）。スマホ・タブレットでは、分類の札（検索欄と一緒に出し入れ）→ 要約タブ の順に並ぶだけ。
          PC では2行ぶん（検索欄の行から）の高さを持ち、画面に止めておく。並びは 要約 → 分類。
          止める位置は、上の帯（64px＋安全領域）＋本文の上の余白（8px）＝もともとの位置。
          これより大きいと、スクロールしていなくても押し下げられて、右の検索欄と上の端がずれる */}
      <aside className="flex min-w-0 flex-col gap-(--page-gap) lg:sticky lg:top-[calc(4.5rem+env(safe-area-inset-top))] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:gap-6">
        <div className={cn("flex min-w-0 flex-col gap-2 md:flex lg:order-2", !searchOpen && "hidden")}>
          <p className="type-caption hidden px-1 lg:block">分類で絞り込む</p>
          <CategoryChips categories={view.categories} value={cats} onChange={setCats} />
        </div>

        {/* 要約タブ。スマホ・タブレットは横に3つ（探しているあいだは隠す）、PC はサイドバーの縦の一覧。
            タブの間を少し空け、載せたときの薄い面が隣の（選んでいる）タブにくっつかないようにする */}
        <TabsList
          className={cn(
            "grid w-full grid-cols-3 gap-1 group-data-horizontal/tabs:h-auto lg:order-1 lg:flex lg:flex-col lg:items-stretch lg:bg-transparent lg:p-0",
            filtering && "max-lg:hidden"
          )}
        >
          {simple ? (
            // シンプル表示：「物品」を押すと検索欄（と分類の札）を開いてすぐ打てるように。もう一度押すと閉じる
            <SummaryTrigger value="low" count={view.activeCount} unit="品" label="物品" onClick={toggleSearch} />
          ) : (
            <SummaryTrigger value="low" count={view.low.length} unit="品" label="定数以下" />
          )}
          <SummaryTrigger value="ord" count={view.orderedCount} unit="件" label={simple ? "発注中" : "発注済み"} />
          <SummaryTrigger value="exp" count={view.expiring.length} unit="件" label="期限間近" />
        </TabsList>
      </aside>

      <div className="flex min-w-0 flex-col gap-(--page-gap) lg:col-start-2 lg:row-start-2">
        <OrderReminder />
        {filtering ? (
          <FilteredResults items={view.search} categories={view.categories} query={q} cats={cats} />
        ) : (
          <>
            {/* 3つとも常に描いておき（forceMount）、選んでいない物は隠す。
                見出しは PC だけ（スマホ・タブレットは上のタブが見出しの代わり） */}
            <TabsContent value="low" forceMount className={PANEL}>
              {simple ? (
                <>
                  <SectionHead title="物品を選んで発注" note={`${view.activeCount}品`} className={PC_ONLY} />
                  <AllByCategory items={view.search} categories={view.categories} />
                </>
              ) : (
                <>
                  <SectionHead title="定数以下" note={`${view.low.length}品`} className={PC_ONLY} />
                  {view.low.length ? (
                    <TileGrid items={view.low} />
                  ) : (
                    <EmptyState icon={CheckmarkCircle02Icon} title="少ない物はありません" />
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="ord" forceMount className={PANEL}>
              <SectionHead title={simple ? "発注中" : "発注済み"} note={`${view.orderedCount}件`} className={PC_ONLY} />
              {/* 入荷は伝票で登録するのが基本なので、発注中の一覧の一番上に置く。
                  伝票（仕切書・納品書）の写真から、届いた物品と使用期限を読んで登録する（その他の「伝票で入荷を登録」と同じ画面）。
                  現場看護師は入荷を登録しないので出さない */}
              {/* 色は「納品登録」と同じ（RECEIVE_ROW_TONE） */}
              {me.role === "staff" ? null : (
                <Button
                  asChild
                  size="lg"
                  className={cn("w-full", RECEIVE_ROW_TONE)}
                >
                  <Link href="/receive-note">
                    <HugeiconsIcon icon={Invoice01Icon} strokeWidth={2} data-icon="inline-start" />
                    伝票を撮って入荷を登録
                  </Link>
                </Button>
              )}
              {view.ordered.length ? (
                // 卸業者のカードは縦に積む（PC ではカードの中の行を2〜3列に並べる）
                <div className="flex flex-col gap-3">
                  {view.ordered.map((g) => (
                    <OrderedGroupCard key={g.wholesalerId} group={g} wide />
                  ))}
                </div>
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
                <EmptyState icon={DeliveryTruck01Icon} title="納品済みの物はありません" />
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

            <TabsContent value="exp" forceMount className={PANEL}>
              <SectionHead title="期限間近" note={`${view.expiring.length}件`} className={PC_ONLY} />
              {view.expiring.length ? (
                <ExpiringList rows={view.expiring} wide />
              ) : (
                <EmptyState icon={CheckmarkCircle02Icon} title="期限が近い物はありません" />
              )}
            </TabsContent>
          </>
        )}
      </div>
    </Tabs>
  )
}
