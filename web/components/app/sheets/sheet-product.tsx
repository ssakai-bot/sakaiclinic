// 作業のシート（使った・発注・納品）の一番上に置く、どの物品の話かの見出し。
// 写真（64px）・品名・いまの在庫。after を渡すと「いまの在庫 → 登録したあとの在庫」を見せる
import { cn } from "cn"

import type { ProductTile } from "@/lib/view/home"

import { ProductThumb } from "../product-thumb"

export function SheetProduct({
  product,
  stock,
  unit,
  after,
}: {
  product: ProductTile
  stock: number
  unit: string
  /** 登録したあとの在庫（数を変えるたびに変わる） */
  after?: number
}) {
  return (
    <div className="flex items-center gap-3">
      <ProductThumb product={product} variant="row" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="type-body line-clamp-2 font-bold">{product.name}</p>
        <p className="type-body flex items-baseline gap-1.5 text-muted-foreground">
          <span>
            いま <span className="type-num font-bold text-foreground">{stock}</span>
            {unit}
          </span>
          {after != null ? (
            // マイナスになるとき（アプリの在庫より多く使った）は赤
            <span className={cn(after < 0 && "text-status-low")}>
              <span aria-hidden="true">→ </span>
              <span className="sr-only">登録すると</span>
              <span className={cn("type-num font-bold", after < 0 ? "text-status-low" : "text-foreground")}>{after}</span>
              {unit}
            </span>
          ) : null}
        </p>
      </div>
    </div>
  )
}
