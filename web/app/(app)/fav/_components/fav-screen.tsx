"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { StarIcon } from "@hugeicons/core-free-icons"

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { useStore } from "@/lib/store/store"
import { buildFavorites } from "@/lib/view/catalog"

import { TileGrid } from "../../_components/home-screen"

/** よく注文の中身。写真の枠を押すと物品の詳細が開き、そこから発注できる */
export function FavScreen() {
  const { state } = useStore()
  const items = React.useMemo(() => buildFavorites(state), [state])

  if (!items.length)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={StarIcon} strokeWidth={2} />
          </EmptyMedia>
          <EmptyTitle>まだありません</EmptyTitle>
          <EmptyDescription>物品を開いて、右上の ★ を押すと、ここに並びます。</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )

  return (
    <>
      <p className="type-caption px-1">押すと詳細が開き、そこから発注できます。</p>
      <TileGrid items={items} showLow />
    </>
  )
}
