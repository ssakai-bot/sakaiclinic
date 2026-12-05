import Image from "next/image"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import type { ProductTile } from "@/lib/view/home"

import { categoryIcon } from "./category-icon"

/**
 * 物品の写真。
 * - tile：一覧の正方形の枠。写真がない物は、枠の中に品名（元のアプリと同じ。写真で探す人が多いので枠の大きさをそろえる）
 * - row：行の左に置く小さい写真（48px）。写真がない物は分類のアイコン
 * 物品の写真は白い背景で撮ってあるので、ダークでも枠の中は白にする。
 * tile を押せるボタン（group/tile）に入れると、マウスを載せたとき枠の線が濃くなり、中身が少し拡大する。
 * 動きを減らす設定（prefers-reduced-motion）では拡大しない。
 */
// 載せたときの拡大。写真の外（枠）は動かさず、中身だけ 1.08 倍にする（枠は overflow-hidden で切る）
const ZOOM =
  "transition-transform duration-300 ease-out group-hover/tile:scale-[1.08] motion-reduce:transition-none motion-reduce:group-hover/tile:scale-100"

export function ProductThumb({
  product,
  variant,
  showLow = false,
  className,
}: {
  product: ProductTile
  variant: "tile" | "row"
  /** 「少ない」バッジを重ねる（少ない物だけの一覧では出さない） */
  showLow?: boolean
  className?: string
}) {
  const isTile = variant === "tile"
  const withBadge = showLow && product.low
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden",
        isTile
          ? "aspect-square w-full rounded-lg ring-1 ring-foreground/10 transition-shadow duration-200 group-hover/tile:ring-foreground/30"
          : "size-12 rounded-md ring-1 ring-foreground/10",
        product.img ? "bg-white" : "bg-muted",
        className
      )}
    >
      {product.img ? (
        <Image
          src={product.img}
          alt=""
          fill
          sizes={isTile ? "(max-width: 512px) 33vw, 168px" : "48px"}
          // 枠との間に余白を置かず、写真の長い辺を枠いっぱいに（短い辺の残りは白い背景）
          className={cn("object-contain", isTile ? ZOOM : "p-0.5")}
        />
      ) : isTile ? (
        // バッジを重ねるときは、上にバッジの分の余白をとって品名と重ならないようにする
        <div
          className={cn(
            "flex size-full flex-col items-center justify-center gap-1.5 p-2 text-center",
            ZOOM,
            withBadge && "pt-7"
          )}
        >
          <HugeiconsIcon
            icon={categoryIcon(product.cat)}
            strokeWidth={1.8}
            className="size-5 text-muted-foreground"
          />
          <span className="line-clamp-3 type-label font-bold break-all">
            {product.name}
          </span>
        </div>
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <HugeiconsIcon
            icon={categoryIcon(product.cat)}
            strokeWidth={1.8}
            className="size-5"
          />
        </div>
      )}
      {withBadge ? (
        <Badge variant="low" className="absolute top-1 right-1">
          少ない
        </Badge>
      ) : null}
    </div>
  )
}
