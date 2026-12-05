"use client"

// 発注・納品・使用期限の行。ホームと発注の画面で同じ物を使う
import { Fragment } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Building03Icon,
  Calendar03Icon,
  PackageReceiveIcon,
  ShoppingCart01Icon,
  Task01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import type { DeliveredRow, ExpiringRow, OrderedGroup, ProductTile } from "@/lib/view/home"

import { notYet } from "./not-yet"
import { ProductThumb } from "./product-thumb"
import { TONE } from "./wholesaler-tone"


// 行と行の間。既定（行の間 10px＋区切り線の上下 8px）だと行が離れすぎるので、区切り線の上下 4px だけにする
// （行そのものの上下 10px は残す）。発注・納品・期限の3つの一覧で同じ間隔
const ROWS_GAP = "gap-0 has-data-[size=sm]:gap-0"

/**
 * 行の説明（小さな文字）の中で、項目の種類を示すアイコンと文字をひとまとまりにする。
 * 暦＝いつ、建物＝卸業者、人＝発注した人。改行してもアイコンと文字が離れないようにする（3つの一覧で共通）
 */
function Meta({
  icon,
  className,
  children,
}: {
  icon: typeof Calendar03Icon
  /** 文字とアイコンの色を変えるとき（卸業者の色など） */
  className?: string
  children: React.ReactNode
}) {
  return (
    <span className={cn("whitespace-nowrap", className)}>
      <HugeiconsIcon
        icon={icon}
        strokeWidth={2}
        aria-hidden="true"
        className="mr-1 inline-block size-3.5 align-[-2px]"
      />
      {children}
    </span>
  )
}

/**
 * 行の左の列（96px）：写真（列の幅の正方形）と、その下にその行の操作ボタン（列の幅いっぱい）。
 * 発注済みの「納品登録」と期限間近の「発注」で、位置と大きさをそろえる
 */
function PhotoColumn({ product, children }: { product: ProductTile; children: React.ReactNode }) {
  return (
    <ItemMedia>
      <div className="flex w-24 flex-col gap-2">
        <ProductThumb product={product} variant="row" className="aspect-square h-auto w-full" />
        {children}
      </div>
    </ItemMedia>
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
          {/* 卸業者（会社）だと分かるように、名前の前に建物のアイコン（名前と同じ色） */}
          <span className={cn("flex min-w-0 items-center gap-1.5 font-bold", tone.text)}>
            <HugeiconsIcon icon={Building03Icon} strokeWidth={2} aria-hidden="true" className="size-4.5 shrink-0" />
            <span className="truncate">{group.name}</span>
          </span>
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
        <ItemGroup className={ROWS_GAP}>
          {group.rows.map((r, i) => (
            <Fragment key={r.orderId}>
              {i > 0 ? <ItemSeparator className="my-1" /> : null}
              {/* 写真の列と文字の間は 16px（既定の 10px だと詰まって見える） */}
              <Item size="sm" className="gap-4">
                {/* 左の列：写真の下に「納品登録」（shadcn の Button そのまま、塗りの default＝緑） */}
                <PhotoColumn product={r.product}>
                  <Button size="lg" className="w-full" onClick={() => notYet("納品の登録")}>
                    <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
                    納品登録
                  </Button>
                </PhotoColumn>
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
                    <Meta icon={Calendar03Icon}>{r.orderedOn} 発注</Meta> ・ <span className="type-num">{r.qty}</span>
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
      <ItemGroup className={ROWS_GAP}>
        {rows.map((r, i) => (
          <Fragment key={r.orderId}>
            {i > 0 ? <ItemSeparator className="my-1" /> : null}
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
                    <Meta icon={Calendar03Icon}>{r.deliveredOn} 納品</Meta> ・ <span className="type-num">{r.qty}</span>
                    {r.unit} ・ <Meta icon={Building03Icon} className={TONE[r.wholesalerTone].text}>
                      {r.wholesaler}
                    </Meta> ・{" "}
                    <Meta icon={UserIcon}>発注 {r.orderedBy}</Meta>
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
      <ItemGroup className={ROWS_GAP}>
        {rows.map((r, i) => (
          <Fragment key={r.lotId}>
            {i > 0 ? <ItemSeparator className="my-1" /> : null}
            {/* 発注済みのカードと同じ形：左の列に写真＋ボタン、文字は写真の上端から 10px 下げる */}
            <Item size="sm" className="gap-4">
              <PhotoColumn product={r.product}>
                {r.ordering ? (
                  // もう発注している物はボタンの代わりに「発注中」（同じ位置・同じ幅）
                  <Badge variant="req" className="h-8 w-full justify-center touch:h-11">
                    発注中
                  </Badge>
                ) : (
                  // 塗りの青（order）。緑の「納品登録」とは別の色で、発注中バッジと同じ系統
                  <Button variant="order" size="lg" className="w-full" onClick={() => notYet("発注")}>
                    <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
                    発注
                  </Button>
                )}
              </PhotoColumn>
              <ItemContent className="min-w-0 self-start pt-2.5">
                {/* 残りの日数は品名のすぐ右に（納品済み・一部納品と同じ置き方） */}
                <ItemTitle className="max-w-full">
                  <span className="min-w-0 truncate">{r.product.name}</span>
                  <Badge variant={r.daysLeft <= 7 ? "low" : "warn"} className="shrink-0">
                    {expiryText(r.daysLeft)}
                  </Badge>
                </ItemTitle>
                <ItemDescription>
                  <Meta icon={Calendar03Icon}>
                    期限 <span className="type-num">{r.expiry}</span>
                  </Meta>{" "}
                  ・ 残り <span className="type-num">{r.remaining}</span>
                  {r.unit}
                </ItemDescription>
              </ItemContent>
            </Item>
          </Fragment>
        ))}
      </ItemGroup>
    </Card>
  )
}
