import Image from "next/image"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import type { ProductTile } from "@/lib/view/home"

import { categoryIcon } from "./category-icon"

/**
 * 物品の写真。
 * - tile：一覧の正方形の枠。写真がない物は、枠の中に品名（元のアプリと同じ。写真で探す人が多いので枠の大きさをそろえる）
 * - row：行の左に置く写真（64px、外枠の線なし）。写真がない物は分類のアイコン
 * 物品の写真は白い背景で撮ってあるので、ダークでも枠の中は白にする（写真のない物も同じ白でそろえる）。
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
  framed = true,
  className,
}: {
  product: ProductTile
  variant: "tile" | "row"
  /** 「少ない」バッジを重ねる（少ない物だけの一覧では出さない） */
  showLow?: boolean
  /**
   * tile の外枠の線。物品の詳細（写真が1枚だけで、並べて見分ける必要がない）では false。
   * ただし写真が無い物は、白い面と品名だけだと形が分からないので、false でも線を付ける
   */
  framed?: boolean
  className?: string
}) {
  const isTile = variant === "tile"
  const withBadge = showLow && product.low
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden",
        isTile
          ? cn(
              "aspect-square w-full rounded-lg",
              (framed || !product.img) && "ring-1 ring-foreground/10 transition-shadow duration-200 group-hover/tile:ring-foreground/30"
            )
          : "size-16 rounded-md",
        // 写真のある・ない物とも白い枠。ダークでも白なので、中の文字・アイコンも明るさで切り替えない濃い色に固定
        "bg-white text-neutral-900",
        className
      )}
    >
      {product.img ? (
        <Image
          src={product.img}
          alt=""
          fill
          // row は既定 64px、発注の行では 96px に広げて使うので、大きい方に合わせて読む
          sizes={isTile ? "(max-width: 512px) 33vw, 168px" : "96px"}
          // 枠との間に余白を置かず、写真の長い辺を枠いっぱいに（短い辺の残りは白い背景）
          className={cn("object-contain", isTile && ZOOM)}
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
            className="size-5 text-neutral-500"
          />
          <span className="line-clamp-3 type-label font-bold break-all">
            {product.name}
          </span>
        </div>
      ) : (
        <div className="flex size-full items-center justify-center text-neutral-500">
          <HugeiconsIcon
            icon={categoryIcon(product.cat)}
            strokeWidth={1.8}
            className="size-5"
          />
        </div>
      )}
      {withBadge ? (
        // 注意の「!」（ほかの注意書きと同じ Alert02Icon）。バッジ既定の 10px では読めないので 12px
        <Badge variant="low" className="absolute right-1 bottom-1 [&>svg]:size-3!">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
          少ない
        </Badge>
      ) : null}
    </div>
  )
}
