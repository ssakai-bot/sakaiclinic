"use client"

// 管理 > 物品・使う物品・期限の対象・期限の一覧（物品を分類ごとに並べる4つの画面）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { PencilEdit02Icon, PlusSignIcon, Upload04Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { CHIP, CHIP_ROW } from "@/components/app/chip"
import { AdminNote, AdminProductRow, RowCard } from "@/components/app/list-rows"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { buildCatalog } from "@/lib/domain/catalog"
import { toYmd } from "@/lib/domain/dates"
import { patchProducts } from "@/lib/domain/master"
import type { Product } from "@/lib/domain/types"
import { useSimple, useStore } from "@/lib/store/store"
import { replaceCatalog } from "@/lib/supabase/catalog"
import { LOGIN_ENABLED } from "@/lib/supabase/config"
import { expiryListRows, groupByCategory } from "@/lib/view/admin"
import { productTile } from "@/lib/view/product-image"
import { readXlsx } from "@/lib/xlsx"

function NothingHere({ title }: { title: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}

/** 発注先リストの Excel を取り込む。物品を追加するとき、JAN コードから品名・卸業者・単価を入れるのに使う */
function CatalogImport() {
  const { state } = useStore()
  const [busy, setBusy] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const run = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const items = buildCatalog(await readXlsx(await file.arrayBuffer()), state.wholesalers)
      if (!items.length) {
        toast.error("取り込める行がありません", { description: "見出しに「JANコード」「商品名」がある Excel を選んでください。" })
        return
      }
      await replaceCatalog(items)
      toast(`発注先リストを取り込みました（${items.length}品）`)
    } catch {
      toast.error("取り込めませんでした", { description: "Excel のファイル（.xlsx）か確かめて、もう一度試してください。" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
        <HugeiconsIcon icon={Upload04Icon} strokeWidth={2} data-icon="inline-start" />
        {busy ? "取り込んでいます…" : "発注先リストを取り込む"}
      </Button>
      <AdminNote>
        Excel の発注先リストを取り込むと、品物を足すときに、バーコードから品名・卸の会社・単価が入ります。取り込むたびに、前の一覧は入れ替わります。
      </AdminNote>
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx"
        className="sr-only"
        tabIndex={-1}
        aria-label="発注先リストのファイル"
        onChange={(e) => {
          void run(e.target.files?.[0])
          e.target.value = ""
        }}
      />
    </div>
  )
}

/** ---- 物品：全部の物品（使わない物も）を ID 順に。追加・編集はシートで ---- */
export function ProductsTab() {
  const { state } = useStore()
  // シンプル表示は定数を使わないので、一覧にも出さない
  const simple = useSimple()
  const { openEditProduct } = useSheets()
  const catName = (id: string) => state.categories.find((c) => c.id === id)?.name ?? "—"
  const products = [...state.products].sort((a, b) => a.id.localeCompare(b.id))
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <SectionHead title="品物" note={`${products.length}品`} />
        <Button onClick={() => openEditProduct(null)}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
          品物を追加
        </Button>
      </div>
      {LOGIN_ENABLED ? <CatalogImport /> : null}
      <RowCard>
        {products.map((p) => (
          <AdminProductRow
            key={p.id}
            product={productTile(p)}
            dim={!p.active}
            description={
              <>
                <span className="type-num">{p.id}</span> ・ {catName(p.cat)}
                {simple ? "" : ` ・ 定数 ${p.par ?? "未設定"}`} ・ いつもの数{" "}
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

  // 行のどこを押しても切り替わるので、押し間違いを防ぐために、変える前に確かめる
  const askActive = (title: string, ids: string[], active: boolean, okLabel: string) =>
    confirm({
      title,
      description: active
        ? "ホーム・発注・見積・棚卸しの一覧に出るようになります。"
        : "ホーム・発注・見積・棚卸しの一覧に出なくなります。データは消えず、あとで戻せます。",
      okLabel,
      onOk: () => {
        close()
        setActive(ids, active)
      },
    })

  return (
    <section className="flex flex-col gap-3">
      <AdminNote>
        使う品物にチェックを入れます。外した品物は、ホーム・発注・見積・棚卸しに出なくなります（データは消えません。またチェックすれば戻ります）。
        <b>
          {nAct}／{all.length}品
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => askActive(`${c.name}の${ids.length}品をすべて使うにしますか`, ids, true, "すべて使う")}
              >
                すべて使う
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => askActive(`${c.name}の${ids.length}品をすべて使わないにしますか`, ids, false, "すべて使わない")}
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
                  onChange={(v) => askActive(`${p.name}を${v ? "使う" : "使わない"}にしますか`, [p.id], v, v ? "使う" : "使わない")}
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
        チェックした品物だけ、納品と棚卸しのときに使用期限を入れます。ホームの「期限間近」にも、この品物だけが出ます。
        <b>{act.filter((p) => p.track).length}品</b>に入れています。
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
        使用期限を入れる品物（「期限を入れる品物」でチェックしたもの）の一覧です。品物を押すと、期限ごとの数を見たり入れたりできます。
        <b>{rows.length}品</b>のうち、期限が未入力の在庫がある品物は<b>{nMiss}品</b>です。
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
