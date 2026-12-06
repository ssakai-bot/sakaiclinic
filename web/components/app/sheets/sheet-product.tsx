"use client"

// 作業のシート（使った・発注・納品・使用期限）の一番上に置く、写真といまの在庫。
// 品名はシートの題に出すので、ここには出さない（写真の alt も空。題で読み上げる）。
// 写真（80px）・いまの在庫。after を渡すと「いま 1箱 → 納品後 3箱」のように、登録したあとの在庫も見せる。
// シンプル表示（管理 > 設定）では在庫の数を扱わないので、写真だけにする（元のアプリと同じ）
import { cn } from "cn"

import { useSimple } from "@/lib/store/store"

import type { ProductTile } from "@/lib/view/home"

import { ProductThumb } from "../product-thumb"

export function SheetProduct({
  product,
  stock,
  unit,
  after,
  afterLabel = "登録後",
}: {
  product: ProductTile
  stock: number
  unit: string
  /** 登録したあとの在庫（数を変えるたびに変わる） */
  after?: number
  /** after の前に「いま」と同じ形で出す言葉（納品後・入荷後・使用後） */
  afterLabel?: string
}) {
  const simple = useSimple()
  // 写真は 80px（行の既定 64px では箱の文字が読めない）。写真の白い余白があるので、文字との間は 16px
  if (simple) return <ProductThumb product={product} variant="row" className="size-20" />
  return (
    <div className="flex items-center gap-4">
      <ProductThumb product={product} variant="row" className="size-20" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="type-body flex items-baseline gap-1.5 text-muted-foreground">
          <span>
            いま <span className="type-num font-bold text-foreground">{stock}</span>
            {unit}
          </span>
          {after != null ? (
            <>
              {/* 矢印は増える＝緑（入荷・納品のボタンと同じ）、減る＝琥珀（使ったのボタンと同じ）。マイナスになるときは赤。
                  矢印を1つの並びの要素にして、前後の空きを同じ（gap の 6px）にする（空白文字は入れない） */}
              <span
                aria-hidden="true"
                className={cn(
                  "font-bold",
                  after < 0 ? "text-status-low" : after >= stock ? "text-status-ok" : "text-status-warn"
                )}
              >
                →
              </span>
              {/* マイナスになるとき（アプリの在庫より多く使った）は赤 */}
              <span className={cn(after < 0 && "text-status-low")}>
                {afterLabel}{" "}
                <span className={cn("type-num font-bold", after < 0 ? "text-status-low" : "text-foreground")}>{after}</span>
                {unit}
              </span>
            </>
          ) : null}
        </p>
      </div>
    </div>
  )
}
