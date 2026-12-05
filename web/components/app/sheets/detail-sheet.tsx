"use client"

// 物品の詳細（元のアプリの shDetail と同じ中身）。
// 上：写真・品名・在庫・状態 → 操作（発注・使った・入荷） → 基本の情報 → 期限ごとの数 → 発注中。
// 「くわしく見る」で、メーカー・JAN・物品ID・最近の出入りを出す（現場看護師には出さない）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Building03Icon,
  Calendar03Icon,
  MinusSignIcon,
  PackageReceiveIcon,
  ShoppingCart01Icon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { useStore } from "@/lib/store/store"
import { buildProductDetail, type ProductDetail } from "@/lib/view/product"

import { notYet } from "../not-yet"
import { ProductThumb } from "../product-thumb"
import { TONE } from "../wholesaler-tone"
import { useSheets } from "./sheets-context"

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })

/** 在庫の状態 → バッジの種類（「目安なし」は色を付けない） */
const STATE_BADGE = { low: "low", ok: "ok", req: "req", none: "outline" } as const

export function DetailSheet({ pid, openedAt }: { pid: string; openedAt: number }) {
  const { state, me } = useStore()
  const { openUse, openOrder, openReceive, openExpiry } = useSheets()
  const [more, setMore] = React.useState(false)
  // 「あと○日」は開いた時点の日付で数える
  const d = React.useMemo(() => buildProductDetail(state, pid, new Date(openedAt), me.role), [state, pid, openedAt, me.role])

  if (!d) return <p className="type-body">この物品は見つかりませんでした。</p>

  const isNurse = me.role === "staff"
  const tone = TONE[d.wholesalerTone]

  return (
    <>
      {/* 写真・品名・在庫 */}
      <div className="flex gap-4">
        <div className="w-28 shrink-0">
          <ProductThumb product={d.product} variant="tile" />
        </div>
        <div className="flex min-w-0 flex-col gap-2 pt-1">
          <p className="type-section line-clamp-3">{d.product.name}</p>
          <div className="flex flex-wrap items-center gap-2">
            <span>
              <span className="type-figure">{d.stock}</span>
              <span className="type-label">{d.unit}</span>
            </span>
            <Badge variant={STATE_BADGE[d.state]}>{d.stateLabel}</Badge>
          </div>
        </div>
      </div>

      {/* 操作。色で取り違えを防ぐ：発注＝青、使った＝琥珀（減る）、入荷＝緑（増える）。現場看護師は入荷なし */}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="order" size="lg" className="col-span-2" onClick={() => openOrder(pid, "detail")}>
          <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
          発注
        </Button>
        <Button variant="use" size="lg" className={cn(isNurse && "col-span-2")} onClick={() => openUse(pid, "detail")}>
          <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} data-icon="inline-start" />
          使った
        </Button>
        {isNurse ? null : (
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
        <Row label="定数">
          {d.par == null ? (
            "未設定"
          ) : (
            <>
              <span className="type-num">{d.par}</span>
              {d.unit}
              <span className="text-muted-foreground">（この数を下回ったら「少ない」）</span>
            </>
          )}
        </Row>
        {more ? (
          <>
            <Row label="メーカー">{d.maker || "未登録"}</Row>
            <Row label="JANコード">{d.jan ? <span className="type-num">{d.jan}</span> : "未登録"}</Row>
            <Row label="いつもの発注数">
              {d.usualOrderQty == null ? (
                "未設定"
              ) : (
                <>
                  <span className="type-num">{d.usualOrderQty}</span>
                  {d.unit}
                </>
              )}
            </Row>
            <Row label="物品ID">
              <span className="type-num">{d.product.id}</span>
            </Row>
          </>
        ) : null}
      </dl>

      {d.track ? (
        <Section title="期限ごとの数">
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
                    <span className="type-body shrink-0">
                      <span className="type-num font-bold">{l.qty}</span>
                      {d.unit}
                    </span>
                  </Item>
                </React.Fragment>
              ))}
            </List>
          ) : (
            <p className="type-caption px-1">在庫はありません</p>
          )}
          {/* 期限の日付や数を直す・別の期限を足す（在庫担当・管理者） */}
          {isNurse ? null : (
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
                  {/* 届いたらここからも登録できる（ホームの発注済みカードの「納品登録」と同じ。‹ で詳細に戻る） */}
                  <ItemActions>
                    <Button onClick={() => openReceive({ orderId: o.orderId }, "detail")}>
                      <HugeiconsIcon icon={PackageReceiveIcon} strokeWidth={2} data-icon="inline-start" />
                      納品登録
                    </Button>
                  </ItemActions>
                </Item>
              </React.Fragment>
            ))}
          </List>
        </Section>
      ) : null}

      {more && !isNurse ? <HistorySection d={d} /> : null}

      {isNurse ? null : (
        <Button variant="ghost" className="self-center" aria-expanded={more} onClick={() => setMore((v) => !v)}>
          {more ? "閉じる" : "くわしく見る"}
          <HugeiconsIcon icon={more ? ArrowUp01Icon : ArrowDown01Icon} strokeWidth={2} data-icon="inline-end" />
        </Button>
      )}

      {me.role === "admin" ? (
        <Button variant="outline" onClick={() => notYet("物品の編集")}>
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
      <h3 className="type-label px-1 text-muted-foreground">{title}</h3>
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
                    {h.kind}{" "}
                    <span className="type-num">
                      {h.qty > 0 ? "+" : ""}
                      {h.qty}
                    </span>
                    {d.unit}
                  </ItemTitle>
                  <ItemDescription>
                    {h.at} ・ {h.user}
                    {h.cancelled ? " ・ 取り消し済み" : ""}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </React.Fragment>
          ))}
        </List>
      ) : (
        <p className="type-caption px-1">まだありません</p>
      )}
    </Section>
  )
}
