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
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { useSimple, useStore } from "@/lib/store/store"
import type { DeliveredRow, ExpiringRow, OrderedGroup, ProductTile } from "@/lib/view/home"

import { useSheets } from "./sheets/sheets-context"
import { ProductThumb } from "./product-thumb"
import { TONE } from "./wholesaler-tone"


// 行と行の間。既定（行の間 10px＋区切り線の上下 8px）だと行が離れすぎるので、区切り線の上下 4px だけにする
// （行そのものの上下 10px は残す）。発注・納品・期限の3つの一覧で同じ間隔
export const ROWS_GAP = "gap-0 has-data-[size=sm]:gap-0"

/** PC（wide）で行を横に並べる列：1024px〜 2列、1280px〜 3列 */
const WIDE_COLUMNS = "lg:grid lg:grid-cols-2 xl:grid-cols-3"

/**
 * 行の説明（小さな文字）の中で、項目の種類を示すアイコンと文字をひとまとまりにする。
 * 暦＝いつ、建物＝卸業者、人＝発注した人。改行してもアイコンと文字が離れないようにする（3つの一覧で共通）
 */
export function Meta({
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
 * 操作ボタンのある行（発注済みの「納品登録」・期限間近の「発注」）の形。
 * 左に写真（96px の正方形）、右に品名・説明、その下（日付の行の下）にボタン。
 * ボタンの幅は 2つの一覧でそろえる（128px。「発注中」バッジも同じ幅・高さ）
 */
const ACTION_WIDTH = "w-32"

/**
 * 「納品登録」と「伝票を撮って入荷を登録」の色（塗りの default に重ねて使う）。
 * 塗りの緑を少しだけ明るくした緑（そのままの濃い緑だと強すぎるため）。物品の詳細の「納品登録」も同じ色
 */
export const RECEIVE_ROW_TONE =
  "bg-[color-mix(in_oklab,var(--primary),white_8%)] hover:bg-[color-mix(in_oklab,var(--primary),white_18%)]"

function ActionRow({
  product,
  title,
  description,
  note,
  action,
  className,
}: {
  product: ProductTile
  title: React.ReactNode
  description: React.ReactNode
  /** 発注したときのメモ。説明（2行で切れる）とは別に、全部出す */
  note?: string
  action: React.ReactNode
  className?: string
}) {
  return (
    // 写真と文字の間は 16px（既定の 10px だと詰まって見える）
    <Item size="sm" className={cn("gap-4", className)}>
      <ItemMedia>
        <ProductThumb product={product} variant="row" className="size-24" />
      </ItemMedia>
      {/* 文字は写真の上端にそろえ、そこから 10px 下げる（ぴったり上だと窮屈に見えるため）。
          メモがあると1行増えるので、行の間を詰めて、写真の上下の中央にそろえる */}
      <ItemContent className={cn("min-w-0", note ? "self-center gap-0.5" : "self-start pt-2.5")}>
        <ItemTitle className="max-w-full">{title}</ItemTitle>
        <ItemDescription>{description}</ItemDescription>
        {/* 文字の大きさと行の高さは、上の日付の行と同じにする */}
        {note ? <p className="text-xs/relaxed break-words whitespace-pre-line">メモ：{note}</p> : null}
        {action ? <div className={note ? "pt-1" : "pt-1.5"}>{action}</div> : null}
      </ItemContent>
    </Item>
  )
}

/**
 * 卸業者ごとの「発注済み（未納品）」。カードの外枠（2px）と名前の色で卸業者を見分ける。
 * wide＝PC で本文の幅いっぱいに出すとき。カードの中の行を横に並べる（2列、1280px〜 3列）。
 * 横に並ぶと区切り線が列をまたいでずれるので、線は消して行の間を空ける
 */
export function OrderedGroupCard({ group, wide }: { group: OrderedGroup; wide?: boolean }) {
  const { openReceive, openOrderList } = useSheets()
  // 現場看護師は入荷（納品）を登録しない。発注中の物を見るだけ
  const isNurse = useStore().me.role === "staff"
  const tone = TONE[group.tone]
  return (
    <Card size="sm" className={cn("ring-2", tone.ring)}>
      {/* 指で使う画面では「発注リスト」が 44px になるので、卸業者名と上下の中央でそろえる */}
      <CardHeader className="items-center">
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
        <CardAction className="row-span-1 self-center">
          {/* 外枠のないボタン。何を開くかはアイコン（発注リスト＝書類の束）で示す */}
          <Button variant="ghost" size="sm" onClick={() => openOrderList(group.wholesalerId)}>
            <HugeiconsIcon icon={Task01Icon} strokeWidth={2} data-icon="inline-start" />
            発注リスト
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        <ItemGroup className={cn(ROWS_GAP, wide && cn(WIDE_COLUMNS, "lg:gap-x-(--page-gap) lg:gap-y-2"))}>
          {group.rows.map((r, i) => (
            <Fragment key={r.orderId}>
              {i > 0 ? <ItemSeparator className={cn("my-1", wide && "lg:hidden")} /> : null}
              <ActionRow
                product={r.product}
                // 「一部納品」は品名のすぐ右に（納品済みと同じ置き方）
                title={
                  <>
                    <span className="min-w-0 truncate">{r.product.name}</span>
                    {r.received > 0 ? (
                      <Badge variant="warn" className="shrink-0">
                        一部納品
                      </Badge>
                    ) : null}
                  </>
                }
                description={
                  <>
                    <Meta icon={Calendar03Icon}>{r.orderedOn} 発注</Meta> ・ <span className="type-num">{r.qty}</span>
                    {r.unit}
                    {r.received > 0 ? (
                      <>
                        中 <span className="type-num">{r.received}</span>
                        {r.unit} 納品済み
                      </>
                    ) : null}
                  </>
                }
                note={r.note}
                // shadcn の Button そのまま（塗りの default＝緑）
                action={
                  isNurse ? null : (
                    <Button
                      size="lg"
                      className={cn(ACTION_WIDTH, RECEIVE_ROW_TONE)}
                      onClick={() => openReceive({ orderId: r.orderId })}
                    >
                      <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
                      納品登録
                    </Button>
                  )
                }
              />
            </Fragment>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}

/** 納品済み。届いた順（新しい物が上）、卸業者では分けない */
export function DeliveredList({ rows }: { rows: DeliveredRow[] }) {
  const { openDetail } = useSheets()
  return (
    <Card size="sm" className="py-1">
      <ItemGroup className={ROWS_GAP}>
        {rows.map((r, i) => (
          <Fragment key={r.orderId}>
            {i > 0 ? <ItemSeparator className="my-1" /> : null}
            <Item size="sm" asChild>
              <button type="button" onClick={() => openDetail(r.product.id)}>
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
                    </Meta>
                    {r.orderedBy ? (
                      <>
                        {" "}
                        ・ <Meta icon={UserIcon}>発注 {r.orderedBy}</Meta>
                      </>
                    ) : null}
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

/**
 * 使用期限が近いロット。期限の近い順。7日以内（と期限切れ）は赤、それより先は琥珀。
 * wide＝PC で本文の幅いっぱいに出すとき。定数以下の写真と同じく1品ずつ別のカードにして、
 * 横に並べる（2列、1280px〜 3列）。外のカードは PC では枠と面を消し、区切り線も出さない
 */
export function ExpiringList({ rows, wide }: { rows: ExpiringRow[]; wide?: boolean }) {
  const { openOrder } = useSheets()
  const { addUsedUp, cancel } = useStore()
  // シンプル表示は在庫の数を見せない（「残り ○箱」を出さない）
  const simple = useSimple()
  /** 使い切った：その期限の分を0にして、この一覧から消す（7秒間は取り消せる。元のアプリの「なくなった」） */
  const usedUp = (r: ExpiringRow) => {
    const group = addUsedUp(r.lotId)
    toast(`${r.product.name}（期限 ${r.expiry}）を一覧から消しました`, {
      duration: 7000,
      action: {
        label: "取り消す",
        onClick: () => {
          cancel(group)
          toast("取り消しました")
        },
      },
    })
  }
  return (
    <Card size="sm" className={cn("py-1", wide && "lg:overflow-visible lg:rounded-none lg:bg-transparent lg:py-0 lg:ring-0")}>
      <ItemGroup className={cn(ROWS_GAP, wide && cn(WIDE_COLUMNS, "lg:gap-3"))}>
        {rows.map((r, i) => (
          <Fragment key={r.lotId}>
            {i > 0 ? <ItemSeparator className={cn("my-1", wide && "lg:hidden")} /> : null}
            {/* 発注済みのカードと同じ形（写真・品名・日付の下にボタン） */}
            <ActionRow
              product={r.product}
              // PC では1品ずつのカード（外のカードと同じ白い面・細い枠・角丸）
              className={cn(wide && "lg:rounded-lg lg:bg-card lg:ring-1 lg:ring-foreground/10")}
              // 残りの日数は品名のすぐ右に（納品済み・一部納品と同じ置き方）
              title={
                <>
                  <span className="min-w-0 truncate">{r.product.name}</span>
                  <Badge variant={r.daysLeft <= 7 ? "low" : "warn"} className="shrink-0">
                    {expiryText(r.daysLeft)}
                  </Badge>
                </>
              }
              description={
                <>
                  <Meta icon={Calendar03Icon}>
                    期限 <span className="type-num">{r.expiry}</span>
                  </Meta>
                  {simple ? null : (
                    <>
                      {" "}
                      ・ 残り <span className="type-num">{r.remaining}</span>
                      {r.unit}
                    </>
                  )}
                </>
              }
              action={
                // 発注（または発注中）と、使い切ったときの「なくなった」を横に並べる
                <div className="flex flex-wrap gap-2">
                  {r.ordering ? (
                    // もう発注している物はボタンの代わりに「発注中」（同じ位置・同じ幅・同じ高さ）
                    <Badge variant="req" className={cn("h-8 justify-center touch:h-11", ACTION_WIDTH)}>
                      発注中
                    </Badge>
                  ) : (
                    // 塗りの青（order）。緑の「納品登録」とは別の色で、発注中バッジと同じ系統
                    <Button variant="order" size="lg" className={ACTION_WIDTH} onClick={() => openOrder(r.product.id)}>
                      <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
                      カゴへ
                    </Button>
                  )}
                  <Button variant="outline" size="lg" onClick={() => usedUp(r)}>
                    なくなった
                  </Button>
                </div>
              }
            />
          </Fragment>
        ))}
      </ItemGroup>
    </Card>
  )
}
