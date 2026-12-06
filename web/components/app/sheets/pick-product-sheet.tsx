"use client"

// 物品を選ぶ（元のアプリの shPickProd）。発注によらない入荷（サンプルなど）で、どの物品が届いたかを選ぶ。
// 品名で絞り込み（多くても40件）、「選ぶ」で入荷の登録を重ねて開く（‹ でここに戻れる）。
// 入力欄に自動でフォーカスしない（スマホでいきなりキーボードが出て、一覧が隠れるため）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { useStore } from "@/lib/store/store"
import { buildPickProducts } from "@/lib/view/product"

import { ProductThumb } from "../product-thumb"
import { useSheets } from "./sheets-context"

export function PickProductSheet() {
  const { state } = useStore()
  const { openReceive } = useSheets()
  const [query, setQuery] = React.useState("")
  const rows = React.useMemo(() => buildPickProducts(state, query), [state, query])

  return (
    <>
      <InputGroup size="lg">
        <InputGroupAddon>
          <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          enterKeyHint="search"
          placeholder="品名で探す"
          aria-label="物品を品名で探す"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <InputGroupAddon align="inline-end">
          {query ? (
            <InputGroupButton size="icon-xs" aria-label="検索の文字を消す" onClick={() => setQuery("")}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </InputGroupButton>
          ) : null}
        </InputGroupAddon>
      </InputGroup>

      {rows.length ? (
        <ItemGroup className="gap-0 rounded-lg border has-data-[size=sm]:gap-0">
          {rows.map((r, i) => (
            <React.Fragment key={r.product.id}>
              {i > 0 ? <ItemSeparator className="my-0" /> : null}
              <Item size="sm">
                <ItemMedia>
                  <ProductThumb product={r.product} variant="row" />
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full">
                    <span className="line-clamp-2">{r.product.name}</span>
                  </ItemTitle>
                  {r.spec ? <ItemDescription>{r.spec}</ItemDescription> : null}
                </ItemContent>
                <ItemActions>
                  <Button variant="outline" onClick={() => openReceive({ pid: r.product.id }, "pick")}>
                    選ぶ
                  </Button>
                </ItemActions>
              </Item>
            </React.Fragment>
          ))}
        </ItemGroup>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>「{query.trim()}」に合う物品はありません</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </>
  )
}
