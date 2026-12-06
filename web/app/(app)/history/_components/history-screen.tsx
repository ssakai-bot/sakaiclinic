"use client"

// 履歴（元のアプリの vHist と同じ中身）。いつ・誰が・何を・いくつ。
// 品名・人の名前で探す＋期間（今日・7日・30日・すべて）＋種類の札、新しい順の一覧（200件まで）。
// 自分の操作（管理者はだれの操作でも）は行の右の「取り消し」で戻せる（逆の数を「取り消し」として記録）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Calendar03Icon, Cancel01Icon, Clock01Icon, Search01Icon, UserIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { CHIP, CHIP_ROW, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { Meta, ROWS_GAP } from "@/components/app/order-lists"
import { ProductThumb } from "@/components/app/product-thumb"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { SidebarCaption, SidebarLayout } from "@/components/app/sidebar-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useNow } from "@/hooks/use-now"
import { useStore } from "@/lib/store/store"
import {
  buildHistory,
  filterHistory,
  HISTORY_LIMIT,
  type HistoryEntry,
  type HistoryKind,
  type HistoryKindFilter,
  type HistoryPeriod,
} from "@/lib/view/history"

const PERIODS: { value: HistoryPeriod; label: string }[] = [
  { value: "1", label: "今日" },
  { value: "7", label: "7日" },
  { value: "30", label: "30日" },
  { value: "all", label: "すべて" },
]

const KINDS: { value: HistoryKindFilter; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "使った", label: "使った" },
  { value: "入荷", label: "入荷" },
  { value: "棚卸し", label: "棚卸し" },
  { value: "取り消し", label: "取り消し" },
  { value: "order", label: "発注" },
]

/** 種類のバッジの色：使った＝琥珀（減る）、入荷＝緑（増える）、発注＝青（ボタンと同じ色）。取り消し系は色なし */
const KIND_BADGE: Record<HistoryKind, "warn" | "ok" | "req" | "secondary" | "outline"> = {
  使った: "warn",
  入荷: "ok",
  棚卸し: "secondary",
  取り消し: "outline",
  発注依頼: "req",
  発注: "req",
  発注取り消し: "outline",
}

export function HistoryScreen() {
  // ページを開いた時刻（ISO）。期間の「今日」の基準
  const now = useNow()
  const { state, me, cancel } = useStore()
  const { confirm, close } = useSheets()
  const [query, setQuery] = React.useState("")
  // 元のアプリと同じく、最初は「この30日」・すべての種類
  const [period, setPeriod] = React.useState<HistoryPeriod>("30")
  const [kind, setKind] = React.useState<HistoryKindFilter>("all")

  const all = React.useMemo(() => buildHistory(state, me), [state, me])
  const rows = React.useMemo(
    () => filterHistory(all, { kind, period, query }, new Date(now)),
    [all, kind, period, query, now]
  )
  const shown = rows.slice(0, HISTORY_LIMIT)

  const askCancel = (e: HistoryEntry) => {
    if (!e.cancelGroup) return
    const group = e.cancelGroup
    confirm({
      title: "この登録を取り消しますか",
      description: "逆の数を「取り消し」として記録し、在庫数を元に戻します。元の記録は消えずに残ります。",
      okLabel: "取り消す",
      danger: true,
      onOk: () => {
        close()
        cancel(group)
        toast("取り消しました")
      },
    })
  }

  return (
    // ホームと同じ形。スマホ・タブレット：検索欄 → 期間・種類の札 → 一覧。
    // PC：左に止めておくサイドバー（期間・種類を縦の一覧に）、右の本文の一番上に検索欄
    <SidebarLayout
      top={
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <InputGroup size="lg">
            <InputGroupAddon>
              <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              enterKeyHint="search"
              placeholder="品名・人の名前で探す"
              aria-label="履歴を探す"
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
      }
      aside={
        <>
          {/* 期間はどれか1つ（外すことはできない） */}
          <div className="flex min-w-0 flex-col gap-2">
            <SidebarCaption>期間</SidebarCaption>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="期間"
              value={period}
              onValueChange={(v) => v && setPeriod(v as HistoryPeriod)}
              className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
            >
              {PERIODS.map((p) => (
                <ToggleGroupItem key={p.value} value={p.value} className={cn(CHIP, CHIP_SIDEBAR)}>
                  {p.value === "1" || p.value === "all" ? p.label : `この${p.label}`}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          {/* 種類もどれか1つ */}
          <div className="flex min-w-0 flex-col gap-2">
            <SidebarCaption>種類</SidebarCaption>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="種類"
              value={kind}
              onValueChange={(v) => v && setKind(v as HistoryKindFilter)}
              className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
            >
              {KINDS.map((k) => (
                <ToggleGroupItem key={k.value} value={k.value} className={cn(CHIP, CHIP_SIDEBAR)}>
                  {k.value === "all" ? "すべての種類" : k.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </>
      }
    >
      <section className="flex min-w-0 flex-col gap-3" aria-live="polite">
        <SectionHead
          title="新しい順"
          note={rows.length > HISTORY_LIMIT ? `${rows.length}件のうち${HISTORY_LIMIT}件` : `${rows.length}件`}
        />
        {shown.length ? (
          <Card size="sm" className="py-1">
            <ItemGroup className={ROWS_GAP}>
              {shown.map((e, i) => (
                <React.Fragment key={e.key}>
                  {i > 0 ? <ItemSeparator className="my-1" /> : null}
                  <HistoryRow entry={e} onCancel={() => askCancel(e)} />
                </React.Fragment>
              ))}
            </ItemGroup>
          </Card>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HugeiconsIcon icon={Clock01Icon} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle>この条件の履歴はありません</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
        {rows.length > HISTORY_LIMIT ? (
          <p className="type-caption px-1">新しい順に{HISTORY_LIMIT}件まで出しています。期間や種類で絞り込んでください。</p>
        ) : null}
      </section>
    </SidebarLayout>
  )
}

function HistoryRow({ entry: e, onCancel }: { entry: HistoryEntry; onCancel: () => void }) {
  return (
    <Item size="sm" className={cn(e.cancelled && "opacity-60")}>
      {/* 写真の下に「取り消し」（写真と同じ幅）。文の側は行の右端まで使える */}
      <ItemMedia className="flex-col">
        <ProductThumb product={e.product} variant="row" />
        {e.cancelGroup ? (
          <Button variant="destructive" size="sm" className="w-full px-1" onClick={onCancel}>
            取り消し
          </Button>
        ) : null}
      </ItemMedia>
      <ItemContent className="min-w-0">
        {/* 1行目は行の右端まで使う：種類のバッジ → 品名（長くても省略しない・折り返す）→ 数と単位（途中で切らない）。
            ひとつながりの文として流すので display:block（line-clamp-none は block になり flex の間隔が消えるため、間隔は余白でとる）。
            数は詳細の「最近の出入り」と同じく、増える＝緑・減る＝琥珀、取り消した記録と発注は色なし */}
        <ItemTitle className={cn("line-clamp-none block w-full wrap-anywhere", e.cancelled && "line-through")}>
          <Badge variant={KIND_BADGE[e.kind]} className="mr-2 align-middle">
            {e.kind}
          </Badge>
          {e.product.name}
          <span className="ml-2 whitespace-nowrap">
            <span
              className={cn(
                "type-num font-bold",
                !e.isOrder && !e.cancelled && (e.qty > 0 ? "text-status-ok" : e.qty < 0 ? "text-status-warn" : "")
              )}
            >
              {!e.isOrder && e.qty > 0 ? "+" : ""}
              {e.qty}
            </span>{" "}
            {e.unit}
          </span>
        </ItemTitle>
        {/* 2行目：日時・人・期限・メモ（省略しない） */}
        <ItemDescription className="line-clamp-none">
          <Meta icon={Calendar03Icon}>{e.at}</Meta>
          {e.user ? (
            <>
              {" "}
              ・ <Meta icon={UserIcon}>{e.user}</Meta>
            </>
          ) : null}
          {e.detail ? ` ・ ${e.detail}` : null}
          {e.cancelled ? " ・ 取り消し済み" : null}
        </ItemDescription>
      </ItemContent>
    </Item>
  )
}
