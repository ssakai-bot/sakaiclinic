"use client"

// 発注・納品・使用期限の行。ホームと発注の画面で同じ物を使う
import { Fragment } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Calendar03Icon, PackageReceiveIcon, Task01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import type { DeliveredRow, ExpiringRow, OrderedGroup } from "@/lib/view/home"

import { notYet } from "./not-yet"
import { ProductThumb } from "./product-thumb"

// Tailwind はクラス名を文字のまま探すので、番号から組み立てずに全部書いておく
const TONE: Record<OrderedGroup["tone"], { ring: string; text: string }> = {
  1: { ring: "ring-tone-1", text: "text-tone-1" },
  2: { ring: "ring-tone-2", text: "text-tone-2" },
  3: { ring: "ring-tone-3", text: "text-tone-3" },
  4: { ring: "ring-tone-4", text: "text-tone-4" },
}

/** 日付の前に置く小さな暦のアイコン。行の中で「いつ」がすぐ目に入るように（発注・納品・期限の3つの一覧で共通） */
function DateIcon() {
  return (
    <HugeiconsIcon
      icon={Calendar03Icon}
      strokeWidth={2}
      aria-hidden="true"
      className="mr-1 inline-block size-3.5 align-[-2px]"
    />
  )
}

/** 卸業者ごとの「発注済み（未納品）」。カードの外枠（2px）と名前の色で卸業者を見分ける */
export function OrderedGroupCard({ group }: { group: OrderedGroup }) {
  const tone = TONE[group.tone]
  return (
    <Card size="sm" className={cn("ring-2", tone.ring)}>
      <CardHeader>
        {/* 件数は卸業者名のすぐ右に、本文より控えめな色で。卸業者名は 16px、件数は一段小さい 14px */}
        <CardTitle className="flex min-w-0 items-baseline gap-2.5 text-base">
          <span className={cn("truncate font-bold", tone.text)}>{group.name}</span>
          <span className="shrink-0 text-sm font-normal text-muted-foreground">
            <span className="type-num">{group.rows.length}</span>件
          </span>
        </CardTitle>
        <CardAction>
          {/* 外枠のないボタン。何を開くかはアイコン（発注リスト＝書類の束）で示す */}
          <Button variant="ghost" size="sm" onClick={() => notYet("発注リスト")}>
            <HugeiconsIcon icon={Task01Icon} strokeWidth={2} data-icon="inline-start" />
            発注リスト
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        <ItemGroup>
          {group.rows.map((r, i) => (
            <Fragment key={r.orderId}>
              {i > 0 ? <ItemSeparator /> : null}
              {/* 写真の列と文字の間は 16px（既定の 10px だと詰まって見える） */}
              <Item size="sm" className="gap-4">
                {/* 左の列：写真の下に「納品登録」。列の幅（96px）をボタンに合わせ、写真はその幅の正方形 */}
                <ItemMedia>
                  <div className="flex w-24 flex-col gap-2">
                    <ProductThumb product={r.product} variant="row" className="aspect-square h-auto w-full" />
                    {/* shadcn の Button をそのまま（塗りの default＝緑）。押せる物と一目で分かるように */}
                    <Button size="lg" className="w-full" onClick={() => notYet("納品の登録")}>
                      <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
                      納品登録
                    </Button>
                  </div>
                </ItemMedia>
                {/* 文字は写真の上端にそろえ、そこから 10px 下げる（ぴったり上だと窮屈に見えるため） */}
                <ItemContent className="min-w-0 self-start pt-2.5">
                  {/* 「一部納品」は品名のすぐ右に（納品済みと同じ置き方） */}
                  <ItemTitle className="max-w-full">
                    <span className="min-w-0 truncate">{r.product.name}</span>
                    {r.received > 0 ? (
                      <Badge variant="warn" className="shrink-0">
                        一部納品
                      </Badge>
                    ) : null}
                  </ItemTitle>
                  <ItemDescription>
                    <DateIcon />
                    {r.orderedOn} 発注 ・ <span className="type-num">{r.qty}</span>
                    {r.unit}
                    {r.received > 0 ? (
                      <>
                        中 <span className="type-num">{r.received}</span>
                        {r.unit} 届いた
                      </>
                    ) : null}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </Fragment>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}

/** 納品済み。届いた順（新しい物が上）、卸業者では分けない */
export function DeliveredList({ rows }: { rows: DeliveredRow[] }) {
  return (
    <Card size="sm" className="py-1">
      <ItemGroup>
        {rows.map((r, i) => (
          <Fragment key={r.orderId}>
            {i > 0 ? <ItemSeparator /> : null}
            <Item size="sm" asChild>
              <button type="button" onClick={() => notYet("物品の詳細")}>
                <ItemMedia>
                  <ProductThumb product={r.product} variant="row" />
                </ItemMedia>
                <ItemContent className="min-w-0">
                  {/* 「納品済み」は品名のすぐ右に。長い品名は省略して、バッジは必ず見せる */}
                  <ItemTitle className="max-w-full">
                    <span className="min-w-0 truncate">{r.product.name}</span>
                    <Badge variant="ok" className="shrink-0">
                      納品済み
                    </Badge>
                  </ItemTitle>
                  <ItemDescription>
                    <DateIcon />
                    {r.deliveredOn} 納品 ・ <span className="type-num">{r.qty}</span>
                    {r.unit} ・ {r.wholesaler} ・ 発注 {r.orderedBy}
                  </ItemDescription>
                </ItemContent>
              </button>
            </Item>
          </Fragment>
        ))}
      </ItemGroup>
    </Card>
  )
}

function expiryText(daysLeft: number) {
  if (daysLeft < 0) return "期限切れ"
  if (daysLeft === 0) return "今日まで"
  return `あと${daysLeft}日`
}

/** 使用期限が近いロット。期限の近い順。7日以内（と期限切れ）は赤、それより先は琥珀 */
export function ExpiringList({ rows }: { rows: ExpiringRow[] }) {
  return (
    <Card size="sm" className="py-1">
      <ItemGroup>
        {rows.map((r, i) => (
          <Fragment key={r.lotId}>
            {i > 0 ? <ItemSeparator /> : null}
            <Item size="sm">
              <ItemMedia>
                <ProductThumb product={r.product} variant="row" />
              </ItemMedia>
              <ItemContent className="min-w-0">
                {/* 残りの日数は品名のすぐ右に（納品済み・一部納品と同じ置き方） */}
                <ItemTitle className="max-w-full">
                  <span className="min-w-0 truncate">{r.product.name}</span>
                  <Badge variant={r.daysLeft <= 7 ? "low" : "warn"} className="shrink-0">
                    {expiryText(r.daysLeft)}
                  </Badge>
                </ItemTitle>
                <ItemDescription>
                  <DateIcon />
                  期限 <span className="type-num">{r.expiry}</span> ・ 残り <span className="type-num">{r.remaining}</span>
                  {r.unit}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                {r.ordering ? (
                  <Badge variant="req">発注中</Badge>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => notYet("発注")}>
                    発注
                  </Button>
                )}
              </ItemActions>
            </Item>
          </Fragment>
        ))}
      </ItemGroup>
    </Card>
  )
}
