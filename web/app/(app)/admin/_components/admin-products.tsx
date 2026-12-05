"use client"

// 管理 > 物品・使う物品・期限の対象・期限の一覧（物品を分類ごとに並べる4つの画面）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { InformationCircleIcon, PencilEdit02Icon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { CHIP, CHIP_ROW } from "@/components/app/chip"
import { ProductThumb } from "@/components/app/product-thumb"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toYmd } from "@/lib/domain/dates"
import { patchProducts } from "@/lib/domain/master"
import type { Product } from "@/lib/domain/types"
import { useStore } from "@/lib/store/store"
import { expiryListRows, groupByCategory } from "@/lib/view/admin"
import type { ProductTile } from "@/lib/view/home"
import { productTile } from "@/lib/view/product-image"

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

function NothingHere({ title }: { title: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}

/** ---- 物品：全部の物品（使わない物も）を ID 順に。追加・編集はシートで ---- */
export function ProductsTab() {
  const { state } = useStore()
  const { openEditProduct } = useSheets()
  const catName = (id: string) => state.categories.find((c) => c.id === id)?.name ?? "—"
  const products = [...state.products].sort((a, b) => a.id.localeCompare(b.id))
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <SectionHead title="物品" note={`${products.length}品目`} />
        <Button onClick={() => openEditProduct(null)}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
          物品を追加
        </Button>
      </div>
      <RowCard>
        {products.map((p) => (
          <AdminProductRow
            key={p.id}
            product={productTile(p)}
            dim={!p.active}
            description={
              <>
                <span className="type-num">{p.id}</span> ・ {catName(p.cat)} ・ 定数 {p.par ?? "未設定"} ・ いつもの数{" "}
                {p.oqd ?? "未設定"}
                {p.active ? "" : " ・ 使わない"}
              </>
            }
            end={
              <Button variant="outline" size="sm" onClick={() => openEditProduct(p.id)} aria-label={`${p.name}を編集`}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} data-icon="inline-start" />
                編集
              </Button>
            }
          />
        ))}
      </RowCard>
    </section>
  )
}

/** チェックボックスの付いた物品の1行（行のどこを押しても切り替わる） */
function CheckRow({
  product,
  checked,
  label,
  badge,
  dim,
  onChange,
}: {
  product: Product
  checked: boolean
  label: string
  badge?: React.ReactNode
  dim?: boolean
  onChange: (v: boolean) => void
}) {
  const id = `chk-${label}-${product.id}`
  return (
    <Item size="sm" asChild className={cn("cursor-pointer", dim && "opacity-55")}>
      <label htmlFor={id}>
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(v) => onChange(v === true)}
          aria-label={`${product.name}${label}`}
          className="size-5"
        />
        <ItemContent className="min-w-0">
          <ItemTitle className="max-w-full">
            <span className="min-w-0 truncate">{product.name}</span>
          </ItemTitle>
          <ItemDescription>
            <span className="type-num">{product.id}</span>
            {product.spec ? ` ・ ${product.spec}` : ""}
          </ItemDescription>
        </ItemContent>
        {badge ? <ItemActions>{badge}</ItemActions> : null}
      </label>
    </Item>
  )
}

/** ---- 使う物品：チェックした物を「使っている」に。外した物は一覧から隠れる ---- */
type UseFilter = "all" | "on" | "off"

export function ActiveTab() {
  const { state, edit } = useStore()
  const { confirm, close } = useSheets()
  const [filter, setFilter] = React.useState<UseFilter>("all")
  const all = state.products
  const nAct = all.filter((p) => p.active).length
  const cats = groupByCategory(state, all, (p) => p)

  const setActive = (ids: string[], active: boolean) => {
    edit((s) => patchProducts(s, ids, { active }))
    toast("保存しました")
  }

  return (
    <section className="flex flex-col gap-3">
      <AdminNote>
        チェックした物品を「使っている」物品にします。外した物は、ホーム・発注・見積依頼・棚卸しの一覧から隠れます（データは消えません。あとでチェックすれば戻ります）。
        <b>
          {nAct}／{all.length}品目
        </b>
        を使っています。
      </AdminNote>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="絞り込み"
        value={filter}
        onValueChange={(v) => v && setFilter(v as UseFilter)}
        className={CHIP_ROW}
      >
        {(
          [
            ["all", "すべて", all.length],
            ["on", "使っている", nAct],
            ["off", "使わない", all.length - nAct],
          ] as const
        ).map(([k, l, n]) => (
          <ToggleGroupItem key={k} value={k} className={CHIP}>
            {l} <span className="type-num font-normal">{n}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {cats.map((c) => {
        const shown = c.items.filter((p) => filter === "all" || (filter === "on") === p.active)
        if (!shown.length) return null
        const ids = c.items.map((p) => p.id)
        return (
          <section key={c.id} className="flex flex-col gap-2">
            <SectionHead title={c.name} note={`${c.items.filter((p) => p.active).length}／${c.items.length}品`} />
            <div className="flex gap-2 px-1">
              <Button variant="outline" size="sm" onClick={() => setActive(ids, true)}>
                すべて使う
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  confirm({
                    title: `${c.name}をすべて使わないにしますか`,
                    description: `${c.items.length}品目が、ホーム・発注・棚卸しの一覧から隠れます。データは消えず、あとでチェックすれば戻ります。`,
                    okLabel: "すべて使わない",
                    onOk: () => {
                      close()
                      setActive(ids, false)
                    },
                  })
                }
              >
                すべて使わない
              </Button>
            </div>
            <RowCard>
              {shown.map((p) => (
                <CheckRow
                  key={p.id}
                  product={p}
                  checked={p.active}
                  label="を使っている"
                  dim={!p.active}
                  badge={p.active ? null : <Badge variant="secondary">使わない</Badge>}
                  onChange={(v) => setActive([p.id], v)}
                />
              ))}
            </RowCard>
          </section>
        )
      })}
    </section>
  )
}

/** ---- 期限の対象：チェックした物だけ、納品・棚卸しで使用期限を入れる ---- */
export function TrackTab() {
  const { state, edit } = useStore()
  const act = state.products.filter((p) => p.active)
  const cats = groupByCategory(state, act, (p) => p)
  return (
    <section className="flex flex-col gap-3">
      <AdminNote>
        チェックした物品だけ、納品と棚卸しのときに使用期限を入れます。ホームの「期限間近」にもこの物品だけが出ます。
        <b>{act.filter((p) => p.track).length}品目</b>に入れています。
      </AdminNote>
      {cats.map((c) => (
        <section key={c.id} className="flex flex-col gap-2">
          <SectionHead title={c.name} note={`${c.items.filter((p) => p.track).length}／${c.items.length}品`} />
          <RowCard>
            {c.items.map((p) => (
              <CheckRow
                key={p.id}
                product={p}
                checked={p.track}
                label="の使用期限を入れる"
                badge={p.track ? <Badge variant="warn">期限あり</Badge> : null}
                onChange={(v) => {
                  edit((s) => patchProducts(s, [p.id], { track: v }))
                  toast("保存しました")
                }}
              />
            ))}
          </RowCard>
        </section>
      ))}
    </section>
  )
}

/** ---- 期限の一覧：期限を入れる物品の、在庫と一番近い期限。押すと使用期限の登録 ---- */
export function ExpiryListTab() {
  const { state } = useStore()
  const { openExpiry } = useSheets()
  const [filter, setFilter] = React.useState<"all" | "miss">("all")
  const rows = expiryListRows(state, toYmd(new Date()))
  const nMiss = rows.filter((r) => r.row.missing).length
  const shown = rows.filter((r) => filter === "all" || r.row.missing)
  const cats = groupByCategory(state, shown, (r) => r.product)
  return (
    <section className="flex flex-col gap-3">
      <AdminNote>
        使用期限を入れる物品（「期限の対象」でチェックした物）の一覧です。物品を押すと、期限ごとの数を確認・入力できます。
        <b>{rows.length}品目</b>のうち、期限が未入力の在庫がある物は<b>{nMiss}品目</b>です。
      </AdminNote>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="絞り込み"
        value={filter}
        onValueChange={(v) => v && setFilter(v as "all" | "miss")}
        className={CHIP_ROW}
      >
        <ToggleGroupItem value="all" className={CHIP}>
          すべて <span className="type-num font-normal">{rows.length}</span>
        </ToggleGroupItem>
        <ToggleGroupItem value="miss" className={CHIP}>
          期限が未入力 <span className="type-num font-normal">{nMiss}</span>
        </ToggleGroupItem>
      </ToggleGroup>
      {cats.length ? (
        cats.map((c) => (
          <section key={c.id} className="flex flex-col gap-2">
            <SectionHead title={c.name} note={`${c.items.length}品`} />
            <RowCard>
              {c.items.map(({ product: p, row: r }) => (
                <AdminProductRow
                  key={p.id}
                  product={r.product}
                  onClick={() => openExpiry(p.id)}
                  description={
                    <>
                      {r.qty ? (
                        <>
                          在庫 <span className="type-num">{r.qty}</span>
                          {r.unit}
                        </>
                      ) : (
                        "在庫なし"
                      )}
                      {r.nearest ? (
                        <>
                          {" "}
                          ・ 一番近い期限 <span className="type-num">{r.nearest}</span>
                        </>
                      ) : null}
                    </>
                  }
                  end={
                    r.missing ? (
                      <Badge variant="warn">期限未入力</Badge>
                    ) : r.expired ? (
                      <Badge variant="low">期限切れ</Badge>
                    ) : null
                  }
                />
              ))}
            </RowCard>
          </section>
        ))
      ) : (
        <NothingHere title="該当する物品はありません" />
      )}
    </section>
  )
}
