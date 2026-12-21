"use client"

// 物品の詳細（元のアプリの shDetail と同じ中身）。
// 題：品名。上：写真・在庫・状態 → 操作（発注・使った・入荷） → 基本の情報 → 期限ごとの数 → 発注中。
// メーカー・JAN・物品ID・最近の出入りは開閉せずいつも出す（現場看護師には出さない）。
// シンプル表示（管理 > 設定）では、在庫の数・定数・使った・入荷・期限ごとの数を隠し、「発注」だけにする
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Building03Icon,
  Calendar03Icon,
  PackageMinusIcon,
  PackageReceiveIcon,
  ShoppingCart01Icon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Toggle } from "@/components/ui/toggle"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { useSimple, useStore } from "@/lib/store/store"
import { buildProductDetail, type ProductDetail } from "@/lib/view/product"

import { RECEIVE_ROW_TONE } from "../order-lists"
import { ProductThumb } from "../product-thumb"
import { TONE } from "../wholesaler-tone"
import { useSheets } from "./sheets-context"

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })

/** 在庫の状態 → 在庫の数の色（バッジは置かず、数そのものに色を付ける。「目安なし」は本文の色） */
const STATE_TEXT = { low: "text-status-low", ok: "text-status-ok", req: "text-status-req", none: "" } as const

export function DetailSheet({ pid, openedAt }: { pid: string; openedAt: number }) {
  const { state, me, toggleFav } = useStore()
  const { openUse, openOrder, openReceive, openExpiry, openEditProduct } = useSheets()
  // 「あと○日」は開いた時点の日付で数える
  const d = React.useMemo(() => buildProductDetail(state, pid, new Date(openedAt), me.role), [state, pid, openedAt, me.role])
  // シンプル表示：在庫の数・定数・使った・入荷・期限ごとの数を隠し、「発注」だけにする（元のアプリと同じ）
  const simple = useSimple()

  if (!d) return <p className="type-body">この物品は見つかりませんでした。</p>

  const isNurse = me.role === "staff"
  const tone = TONE[d.wholesalerTone]

  return (
    <>
      {/* 写真・在庫・定数（品名はシートの題に出す）。写真の縦の真ん中にそろえる。
          定数は在庫と見比べる数なので、下の情報の表ではなく在庫のすぐ下に置く */}
      <div className="flex items-center gap-4">
        <div className="w-28 shrink-0">
          <ProductThumb product={d.product} variant="tile" framed={false} />
        </div>
        {/* 写真に外枠が無いので、数が写真にくっついて見えないよう左を少し多めに空ける（写真との間 24px） */}
        <div className={cn("flex min-w-0 flex-col gap-1 pl-2", simple && "hidden")}>
          <p className={STATE_TEXT[d.state]}>
            <span className="type-figure">{d.stock}</span>
            <span className="type-label">{d.unit}</span>
            {/* 色だけでは伝わらない人のために、状態の名前を読み上げには残す */}
            {d.stateLabel ? <span className="sr-only">（{d.stateLabel}）</span> : null}
          </p>
          <p className="type-body text-muted-foreground">
            定数{" "}
            {d.par == null ? (
              "未設定"
            ) : (
              <>
                <span className="type-num text-foreground">{d.par}</span>
                <span className="text-foreground">{d.unit}</span>
              </>
            )}
          </p>
        </div>
        {/* お気に入り（ホームの「お気に入り」で絞り込める）。入っているときは琥珀色の★を塗る */}
        <Toggle
          pressed={d.fav}
          onPressedChange={(on) => {
            toggleFav(pid)
            toast(on ? "お気に入りに入れました" : "お気に入りから外しました")
          }}
          aria-label={d.fav ? "お気に入りから外す" : "お気に入りに入れる"}
          className="ml-auto size-11 shrink-0 self-start rounded-full bg-muted text-muted-foreground data-[state=on]:bg-status-warn/15 data-[state=on]:text-status-warn"
        >
          <HugeiconsIcon
            icon={StarIcon}
            strokeWidth={2}
            className="size-5.5 group-data-[state=on]/toggle:fill-current"
          />
        </Toggle>
      </div>

      {/* 操作。色で取り違えを防ぐ：発注＝青、使った＝琥珀（減る）、入荷＝緑（増える）。現場看護師は入荷なし */}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="order" size="lg" className="h-12 touch:h-16 col-span-2" onClick={() => openOrder(pid, "detail")}>
          <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
          カゴに入れる
        </Button>
        {/* 主な操作の「発注」だけ高さ 1.5 倍。使った・入荷は補助なので lg のまま */}
        {simple ? null : (
          <Button variant="use" size="lg" className={cn(isNurse && "col-span-2")} onClick={() => openUse(pid, "detail")}>
            <HugeiconsIcon icon={PackageMinusIcon} strokeWidth={2} data-icon="inline-start" />
            使った
          </Button>
        )}
        {isNurse || simple ? null : (
          <Button variant="receive" size="lg" onClick={() => openReceive({ pid }, "detail")}>
            <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
            入荷を登録
          </Button>
        )}
      </div>

      {/* 基本の情報 */}
      <dl className="type-body grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
        <Row label="分類">{d.category}</Row>
        <Row label="規格">{d.spec || "—"}</Row>
        <Row label="卸業者">
          <span className={cn("inline-flex items-center gap-1", tone.text)}>
            <HugeiconsIcon icon={Building03Icon} strokeWidth={2} aria-hidden="true" className="size-4" />
            {d.wholesaler}
          </span>
        </Row>
        {d.showPrice ? (
          <Row label="仕入単価">
            {d.price != null ? (
              <>
                <span className="type-num font-bold">{yen.format(d.price)}</span> ／{d.unit}
              </>
            ) : (
              <span className="text-muted-foreground">見積の単価が未登録です</span>
            )}
          </Row>
        ) : null}
        {/* 通常の発注数・メーカー・JAN・物品ID は、在庫担当・管理者にはいつも出す（開閉のボタンは置かない）。
            通常の発注数は発注のときに単価と一緒に見るので、単価のすぐ下 */}
        {isNurse ? null : (
          <>
            <Row label="通常の発注数">
              {d.usualOrderQty == null ? (
                "未設定"
              ) : (
                <>
                  <span className="type-num">{d.usualOrderQty}</span>
                  {d.unit}
                </>
              )}
            </Row>
            <Row label="メーカー">{d.maker || "未登録"}</Row>
            <Row label="JANコード">{d.jan ? <span className="type-num">{d.jan}</span> : "未登録"}</Row>
            <Row label="物品ID">
              <span className="type-num">{d.product.id}</span>
            </Row>
          </>
        )}
      </dl>

      {d.track ? (
        <Section title={simple ? "使用期限" : "期限ごとの数"}>
          {d.lots.length ? (
            <List>
              {d.lots.map((l, i) => (
                <React.Fragment key={l.lotId}>
                  {i > 0 ? <ItemSeparator className="my-0" /> : null}
                  <Item size="sm">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="max-w-full">
                        <span className="type-num">{l.expiry}</span>
                        {l.daysLeft != null ? (
                          <Badge variant={l.badge} className="shrink-0">
                            {l.daysLeft < 0 ? "期限切れ" : l.daysLeft === 0 ? "今日まで" : `あと${l.daysLeft}日`}
                          </Badge>
                        ) : null}
                      </ItemTitle>
                    </ItemContent>
                    {/* シンプル表示は数を見せない（期限だけ） */}
                    {simple ? null : (
                      <span className="type-body shrink-0">
                        <span className="type-num font-bold">{l.qty}</span>
                        {d.unit}
                      </span>
                    )}
                  </Item>
                </React.Fragment>
              ))}
            </List>
          ) : (
            <p className="type-caption">在庫はありません</p>
          )}
          {/* 期限の日付や数を直す・別の期限を足す（在庫担当・管理者。シンプル表示では数を扱わないので出さない） */}
          {isNurse || simple ? null : (
            <Button variant="outline" onClick={() => openExpiry(pid, "detail")}>
              <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} data-icon="inline-start" />
              期限と数を直す
            </Button>
          )}
        </Section>
      ) : null}

      {d.openOrders.length ? (
        <Section title="発注中">
          <List>
            {d.openOrders.map((o, i) => (
              <React.Fragment key={o.orderId}>
                {i > 0 ? <ItemSeparator className="my-0" /> : null}
                <Item size="sm">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="max-w-full">
                      <span className="type-num">{o.qty}</span>
                      {d.unit}
                      {o.received > 0 ? (
                        <Badge variant="warn" className="shrink-0">
                          一部納品（{o.received}
                          {d.unit}）
                        </Badge>
                      ) : null}
                    </ItemTitle>
                    <ItemDescription>
                      <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} aria-hidden="true" className="mr-1 inline-block size-3.5 align-[-2px]" />
                      {o.orderedOn} 発注 ・{" "}
                      <span className={TONE[o.wholesalerTone].text}>
                        <HugeiconsIcon icon={Building03Icon} strokeWidth={2} aria-hidden="true" className="mr-1 inline-block size-3.5 align-[-2px]" />
                        {o.wholesaler}
                      </span>
                    </ItemDescription>
                  </ItemContent>
                  {/* 届いたらここからも登録できる（ホームの発注済みカードの「納品登録」と同じ。‹ で詳細に戻る）。
                      現場看護師は入荷を登録しないので出さない */}
                  {isNurse ? null : (
                    <ItemActions>
                      <Button
                        className={RECEIVE_ROW_TONE}
                        onClick={() => openReceive({ orderId: o.orderId }, "detail")}
                      >
                        <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
                        納品登録
                      </Button>
                    </ItemActions>
                  )}
                </Item>
              </React.Fragment>
            ))}
          </List>
        </Section>
      ) : null}

      {isNurse ? null : <HistorySection d={d} />}

      {me.role === "admin" ? (
        <Button variant="outline" onClick={() => openEditProduct(pid, "detail")}>
          この物品を編集する
        </Button>
      ) : null}
    </>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {/* 上の情報の項目名（分類・定数 …）と同じ大きさ・色・左端にそろえる */}
      <h3 className="type-body text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

/** 枠で囲んだ行の一覧（シートの中の小さな表） */
function List({ children }: { children: React.ReactNode }) {
  return <ItemGroup className="gap-0 rounded-lg border has-data-[size=sm]:gap-0">{children}</ItemGroup>
}

function HistorySection({ d }: { d: ProductDetail }) {
  return (
    <Section title="最近の出入り">
      {d.history.length ? (
        <List>
          {d.history.map((h, i) => (
            <React.Fragment key={h.group}>
              {i > 0 ? <ItemSeparator className="my-0" /> : null}
              <Item size="sm" className={cn(h.cancelled && "opacity-60")}>
                <ItemContent className="min-w-0">
                  <ItemTitle className={cn("max-w-full", h.cancelled && "line-through")}>
                    {h.kind}
                    {/* 数と単位は1つにまとめ、間は半角の空白1つ（題の中の gap 8px では離れすぎる）。数は増える＝緑・減る＝琥珀
                        （入荷・使ったのボタンと同じ色）。取り消した記録は色を付けない */}
                    <span>
                      <span
                        className={cn(
                          "type-num font-bold",
                          !h.cancelled && (h.qty > 0 ? "text-status-ok" : h.qty < 0 ? "text-status-warn" : "")
                        )}
                      >
                        {h.qty > 0 ? "+" : ""}
                        {h.qty}
                      </span>{" "}
                      {d.unit}
                    </span>
                  </ItemTitle>
                  <ItemDescription>
                    {h.at}
                    {h.user ? ` ・ ${h.user}` : null}
                    {h.cancelled ? " ・ 取り消し済み" : ""}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </React.Fragment>
          ))}
        </List>
      ) : (
        <p className="type-caption">まだありません</p>
      )}
    </Section>
  )
}
