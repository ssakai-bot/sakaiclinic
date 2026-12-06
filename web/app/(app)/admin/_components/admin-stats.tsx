"use client"

// 管理 > 購入の統計（元のアプリの vStats と同じ4つの見方）。
// 年度・見たいことの札はサイドバー（スマホは上）、中身は本文。計算は lib/view/stats.ts
import * as React from "react"
import { cn } from "cn"

import { CHIP, CHIP_ROW, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { SidebarCaption } from "@/components/app/sidebar-layout"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemTitle } from "@/components/ui/item"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useSimple, useStore } from "@/lib/store/store"
import {
  PAR_JUDGE_LABEL,
  itemsView,
  man,
  monthLabel,
  moneyView,
  parView,
  statsBase,
  statsQuoteName,
  wholesalerView,
  type ParJudge,
} from "@/lib/view/stats"

import { AdminNote, AdminProductRow, RowCard } from "@/components/app/list-rows"

export type StatsKind = "money" | "items" | "par" | "wh"

export interface StatsQuery {
  /** 年度（null は一番新しい年度） */
  year: number | null
  view: StatsKind
  /** 何を何個の並び順 */
  sort: "n" | "amt"
}

const VIEWS: { key: StatsKind; label: string }[] = [
  { key: "money", label: "毎月いくら" },
  { key: "items", label: "何を何個" },
  { key: "par", label: "定数の参考" },
  { key: "wh", label: "卸の分け方" },
]

const yen = (v: number) => `${v.toLocaleString("ja-JP")}円`

/** シンプル表示は定数を使わないので「定数の参考」を出さない（選んでいたら「毎月いくら」にする。元のアプリと同じ） */
function viewFor(view: StatsKind, simple: boolean): StatsKind {
  return simple && view === "par" ? "money" : view
}

/** 年度と見たいことの札 */
export function StatsFilters({ query, onChange }: { query: StatsQuery; onChange: (q: StatsQuery) => void }) {
  const { state } = useStore()
  const simple = useSimple()
  const b = statsBase(state, query.year)
  return (
    <>
      <div className="flex min-w-0 flex-col gap-2">
        <SidebarCaption>年度</SidebarCaption>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="年度"
          value={String(b.year)}
          onValueChange={(v) => v && onChange({ ...query, year: Number(v) })}
          className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
        >
          {b.years.map((y) => (
            <ToggleGroupItem key={y} value={String(y)} className={cn(CHIP, CHIP_SIDEBAR)}>
              {y}年度
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="type-caption px-1">
          {b.year}年9月〜{b.year + 1}年8月
          {b.have.length < 12 ? `（いま ${b.have.length}か月分のデータ）` : ""}
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <SidebarCaption>見たいこと</SidebarCaption>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="見たいこと"
          value={viewFor(query.view, simple)}
          onValueChange={(v) => v && onChange({ ...query, view: v as StatsKind })}
          className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
        >
          {VIEWS.filter((v) => !(simple && v.key === "par")).map((v) => (
            <ToggleGroupItem key={v.key} value={v.key} className={cn(CHIP, CHIP_SIDEBAR)}>
              {v.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </>
  )
}

export function StatsTab({ query, onChange }: { query: StatsQuery; onChange: (q: StatsQuery) => void }) {
  const { state } = useStore()
  const view = viewFor(query.view, useSimple())
  const quote = statsQuoteName(state)
  const note = (
    <AdminNote>金額は、実際に払った額ではありません。購入数に、物品の見積単価（{quote}）をかけた計算です。</AdminNote>
  )
  if (view === "money")
    return (
      <>
        <MoneyView year={query.year} />
        {note}
      </>
    )
  if (view === "items")
    return <ItemsView year={query.year} sort={query.sort} onSort={(sort) => onChange({ ...query, sort })} />
  if (view === "par") return <ParView year={query.year} />
  return (
    <>
      <WholesalerView year={query.year} />
      {note}
    </>
  )
}

/** 去年との差。増えた（払う額が増えた）は琥珀、減ったは緑 */
function Delta({ now, prev }: { now: number; prev: number }) {
  const up = now >= prev
  const pct = prev ? `（${up ? "+" : "−"}${Math.abs(((now - prev) / prev) * 100).toFixed(0)}%）` : ""
  return (
    <b className={cn("type-num", now > prev ? "text-status-warn" : "text-status-ok")}>
      {up ? "+" : "−"}
      {man(Math.abs(now - prev))}
      {pct}
    </b>
  )
}

function Bar({ value, max, muted = false }: { value: number; max: number; muted?: boolean }) {
  const pct = Math.max(value > 0 ? 1 : 0, (value / max) * 100)
  return (
    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <div className={cn("h-full rounded-full", muted ? "bg-muted-foreground/40" : "bg-primary")} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** ---- 毎月いくら ---- */
function MoneyView({ year }: { year: number | null }) {
  const { state } = useStore()
  const v = moneyView(state, year)
  return (
    <>
      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <div>
              <p className="type-caption">この年度の合計</p>
              <p className="type-num text-2xl font-bold">{man(v.total)}</p>
            </div>
            <div>
              <p className="type-caption">1か月の平均</p>
              <p className="type-num text-2xl font-bold">{man(v.perMonth)}</p>
            </div>
          </div>
          {v.compared.length ? (
            <p className="type-body">
              去年の同じ月（{v.compared.map(monthLabel).join("・")}）と比べると：去年 {man(v.comparedPrev)} → 今年{" "}
              {man(v.comparedNow)} <Delta now={v.comparedNow} prev={v.comparedPrev} />
            </p>
          ) : (
            <p className="type-caption">
              去年の同じ月のデータがないため、去年との比較はありません（データは2025年4月からです）。
            </p>
          )}
        </CardContent>
      </Card>
      <section className="flex flex-col gap-3">
        <SectionHead title="月ごとの金額" note={v.compared.length ? "濃い線＝今年　薄い線＝去年の同じ月" : undefined} />
        <RowCard>
          {v.rows.map((r) => (
            <div key={r.m} className="px-3 py-2">
              <div className="flex items-baseline justify-between gap-3">
                <b className="type-body">{r.label}</b>
                <span className="type-num">{r.has ? man(r.amt) : "—"}</span>
              </div>
              {r.has ? <Bar value={r.amt} max={v.max} /> : null}
              {r.has && r.prevHas ? (
                <>
                  <Bar value={r.prevAmt} max={v.max} muted />
                  <div className="type-caption mt-1 flex justify-between gap-3">
                    <span>去年の同じ月 {man(r.prevAmt)}</span>
                    <Delta now={r.amt} prev={r.prevAmt} />
                  </div>
                </>
              ) : null}
            </div>
          ))}
        </RowCard>
      </section>
    </>
  )
}

/** ---- 何を何個：物品 × 月の表（横にスクロール）。品名を押すと物品の詳細 ---- */
function ItemsView({ year, sort, onSort }: { year: number | null; sort: "n" | "amt"; onSort: (s: "n" | "amt") => void }) {
  const { state } = useStore()
  const { openDetail } = useSheets()
  const v = itemsView(state, year, sort)
  return (
    <>
      <AdminNote>
        物品ごとに、月ごとの購入数（箱など）を表にしました。横にスクロールできます。品名を押すと、物品の詳細が開きます。
      </AdminNote>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="並び順"
        value={sort}
        onValueChange={(s) => s && onSort(s as "n" | "amt")}
        className={CHIP_ROW}
      >
        <ToggleGroupItem value="n" className={CHIP}>
          数の多い順
        </ToggleGroupItem>
        <ToggleGroupItem value="amt" className={CHIP}>
          金額の多い順
        </ToggleGroupItem>
      </ToggleGroup>
      <Card size="sm" className="py-0">
        <Table className="type-num">
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-10 min-w-40 bg-card">物品</TableHead>
              {v.have.map((m) => (
                <TableHead key={m} className="text-right">
                  {monthLabel(m)}
                </TableHead>
              ))}
              <TableHead className="text-right">合計</TableHead>
              <TableHead className="text-right">金額</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {v.rows.map((r) => (
              <TableRow key={r.product.id}>
                <TableCell className="sticky left-0 z-10 max-w-44 bg-card whitespace-normal">
                  <button
                    type="button"
                    onClick={() => openDetail(r.product.id)}
                    className="text-left font-semibold underline-offset-2 hover:underline"
                  >
                    {r.product.name}
                  </button>
                  <span className="type-caption block">{r.unit}</span>
                </TableCell>
                {v.have.map((m) => (
                  <TableCell key={m} className="text-right">
                    {r.byMonth[m] ?? ""}
                  </TableCell>
                ))}
                <TableCell className="text-right font-bold">{r.n}</TableCell>
                <TableCell className="text-right">{man(r.amt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {v.unknown.length ? (
        <section className="flex flex-col gap-3">
          <SectionHead title="アプリに物品がない購入" note={`${v.unknown.length}種類`} />
          <RowCard>
            {v.unknown.map((u) => (
              <Item key={u.jan} size="sm">
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full">
                    <span className="min-w-0 truncate">{u.name}</span>
                  </ItemTitle>
                  <p className="type-caption">
                    JAN <span className="type-num">{u.jan}</span> ・ 購入 {u.count}回 ・ 数量 {u.n}
                  </p>
                </ItemContent>
              </Item>
            ))}
          </RowCard>
        </section>
      ) : null}
    </>
  )
}

const JUDGE_BADGE: Record<ParJudge, "low" | "warn" | "ok" | "secondary"> = {
  few: "low",
  many: "warn",
  fit: "ok",
  none: "secondary",
}

/** ---- 定数の参考：月平均と今の定数を比べる ---- */
function ParView({ year }: { year: number | null }) {
  const { state } = useStore()
  const { openDetail } = useSheets()
  const v = parView(state, year)
  return (
    <>
      <AdminNote>
        <b>定数</b>は、「これを下回ったら発注する」目安の数です。いまの定数が、実際に使う量に合っているかを見ます。月平均は、この年度の購入数を月数で割った数です。
        {v.monthCount < 6 ? <b>データが{v.monthCount}か月分しかないので、参考程度にしてください。</b> : null}
      </AdminNote>
      <p className="type-caption px-1">
        判定の決め方（あくまで目安です）：定数が月平均より少ない物は<b>少なめ</b>、月平均の2倍をこえる物（定数2以上）は
        <b>多め</b>、それ以外は<b>ちょうど</b>です。
      </p>
      <div className="flex flex-wrap gap-2 px-1">
        {(Object.keys(JUDGE_BADGE) as ParJudge[]).map((k) => (
          <Badge key={k} variant={JUDGE_BADGE[k]}>
            {PAR_JUDGE_LABEL[k]} <span className="type-num">{v.counts[k]}</span>
          </Badge>
        ))}
      </div>
      {v.rows.length ? (
        <RowCard>
          {v.rows.map((r) => (
            <AdminProductRow
              key={r.product.id}
              product={r.product}
              onClick={() => openDetail(r.product.id)}
              description={
                <>
                  {r.avg ? (
                    <>
                      月平均 <span className="type-num">{r.avg.toFixed(1)}</span>
                      {r.unit}
                    </>
                  ) : (
                    "この年度は購入なし"
                  )}{" "}
                  ／ 今の定数 <span className="type-num">{r.par}</span>
                  {r.unit}
                </>
              }
              end={<Badge variant={JUDGE_BADGE[r.judge]}>{PAR_JUDGE_LABEL[r.judge]}</Badge>}
            />
          ))}
        </RowCard>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>定数を決めた物品がありません</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </>
  )
}

/** ---- 卸の分け方：実際の購入と「いちばん安い卸で買っていたら」 ---- */
function WholesalerView({ year }: { year: number | null }) {
  const { state } = useStore()
  const { openDetail } = useSheets()
  const v = wholesalerView(state, year)
  const pc = (x: number, t: number) => (t ? `${((x / t) * 100).toFixed(0)}%` : "0%")
  const amountRow = (key: string, label: string, amount: number, total: number, ok = false) => (
    <Item key={key} size="sm">
      <ItemContent>
        <ItemTitle>{label}</ItemTitle>
      </ItemContent>
      <ItemActions className="flex-col items-end gap-0">
        <b className={cn("type-num", ok && "text-status-ok")}>{man(amount)}</b>
        <span className="type-caption type-num">{pc(amount, total)}</span>
      </ItemActions>
    </Item>
  )
  return (
    <>
      <AdminNote>
        どの卸から、どれだけ買っているかを見ます。「いちばん安い卸で買っていたら」という計算と比べて、振り分けを考えるための画面です。
      </AdminNote>
      <section className="flex flex-col gap-3">
        <SectionHead title="実際の購入（金額）" />
        <RowCard>{v.wholesalers.map((w) => amountRow(w.id, w.name, w.actual, v.actualTotal))}</RowCard>
      </section>
      <section className="flex flex-col gap-3">
        <SectionHead title="いちばん安い卸で買っていたら" />
        <RowCard>
          {[
            ...v.wholesalers.map((w) => amountRow(w.id, w.name, w.best, v.bestTotal)),
            amountRow("saved", "安くなる金額", v.actualTotal - v.bestTotal, v.actualTotal, true),
          ]}
        </RowCard>
      </section>
      <section className="flex flex-col gap-3">
        <SectionHead title="他の卸のほうが安い物" note={`${v.savingsCount}品目`} />
        {v.savings.length ? (
          <RowCard>
            {v.savings.map((s) => (
              <AdminProductRow
                key={s.product.id}
                product={s.product}
                onClick={() => openDetail(s.product.id)}
                description={
                  <>
                    {s.from} <span className="type-num">{yen(s.fromPrice)}</span> → {s.to}{" "}
                    <span className="type-num">{yen(s.toPrice)}</span> ・ 購入 <span className="type-num">{s.n}</span>
                    {s.unit}
                  </>
                }
                end={<b className="type-num">{man(s.saved)}</b>}
              />
            ))}
          </RowCard>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>ありません</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </section>
      <p className="type-caption px-1">
        見積の単価がほかの卸の5分の1以下など、桁が違う物は、入力の違いかもしれないので、比べていません。購入の実績がない卸は、見積の単価だけで比べています。
      </p>
    </>
  )
}
