"use client"

// 管理・見積・QR などの画面で使う、物品の行の一覧と説明の箱
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { ProductThumb } from "@/components/app/product-thumb"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import type { ProductTile } from "@/lib/view/home"

/** 画面の上の説明（元のアプリの info-box） */
export function AdminNote({ children }: { children: React.ReactNode }) {
  return (
    <Alert>
      <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

/** 物品の1行：写真・品名・説明・右端（バッジやボタン）。onClick があれば行ごと押せる */
export function AdminProductRow({
  product,
  description,
  end,
  dim = false,
  onClick,
}: {
  product: ProductTile
  description: React.ReactNode
  end?: React.ReactNode
  /** 使わない物品は薄く */
  dim?: boolean
  onClick?: () => void
}) {
  const body = (
    <>
      <ItemMedia>
        <ProductThumb product={product} variant="row" />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="max-w-full">
          <span className="min-w-0 truncate">{product.name}</span>
        </ItemTitle>
        <ItemDescription>{description}</ItemDescription>
      </ItemContent>
      {end ? <ItemActions>{end}</ItemActions> : null}
    </>
  )
  if (onClick)
    return (
      <Item size="sm" asChild className={cn(dim && "opacity-55")}>
        <button type="button" onClick={onClick} className="w-full text-left">
          {body}
        </button>
      </Item>
    )
  return (
    <Item size="sm" className={cn(dim && "opacity-55")}>
      {body}
    </Item>
  )
}

/** 物品の行を並べる面（行の間に線） */
export function RowCard({ children }: { children: React.ReactNode[] }) {
  return (
    <Card size="sm" className="py-1">
      <ItemGroup className="gap-0 has-data-[size=sm]:gap-0">
        {children.map((c, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <ItemSeparator className="my-1" /> : null}
            {c}
          </React.Fragment>
        ))}
      </ItemGroup>
    </Card>
  )
}
