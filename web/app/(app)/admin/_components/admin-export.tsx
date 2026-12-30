"use client"

// 見積依頼データの出力（元のアプリの vExport と同じ）。使っている物品の一覧を、卸業者に渡す CSV にする。
// だれに渡すか（まとめて／1社）を選び、「CSVを出力する」でダウンロード。前回の出力のあとに足した物品は備考に「新規」
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Download04Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { CHIP, CHIP_ROW, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { SidebarCaption, SidebarLayout } from "@/components/app/sidebar-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { monthDayJa, toYmd } from "@/lib/domain/dates"
import { markExported } from "@/lib/domain/master"
import { isNewSince, lastExportOf, quoteRows, toCsv } from "@/lib/domain/quote"
import { useStore } from "@/lib/store/store"
import { productTile } from "@/lib/view/product-image"

import { AdminNote, AdminProductRow, RowCard } from "@/components/app/list-rows"

/** 文字をファイルとしてダウンロードさせる */
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** embedded＝管理の中に出すとき（管理の左のサイドバーがあるので、渡す先の札は本文の上に横に並べる） */
export function ExportScreen({ embedded = false }: { embedded?: boolean }) {
  const { state, edit } = useStore()
  const { openEditProduct } = useSheets()
  const [target, setTarget] = React.useState("all")
  const active = state.wholesalers.filter((w) => w.active)
  // 使わないにした卸業者を選んでいたら、まとめてに戻す
  const sel = target === "all" || active.some((w) => w.id === target) ? target : "all"
  const { head, rows, list } = quoteRows(state, sel)
  const noJan = list.filter((p) => !p.jan)
  const fresh = list.filter((p) => isNewSince(state, p, sel))
  const last = lastExportOf(state, sel)
  const who = sel === "all" ? "全社" : (active.find((w) => w.id === sel)?.name ?? sel)

  const exportCsv = () => {
    try {
      download(`見積依頼_${who}_${toYmd(new Date()).replace(/-/g, "")}.csv`, toCsv(head, rows))
    } catch (e) {
      toast.error("CSVを出力できませんでした", { description: e instanceof Error ? e.message : undefined })
      return
    }
    edit((s) => markExported(s, sel, new Date().toISOString()))
    toast(`${who}向けに ${rows.length}品目を出力しました`)
  }

  const chips = (
    <div className="flex min-w-0 flex-col gap-2">
      {embedded ? null : <SidebarCaption>だれに渡すデータか</SidebarCaption>}
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="だれに渡すデータか"
        value={sel}
        onValueChange={(v) => v && setTarget(v)}
        className={cn(CHIP_ROW, !embedded && CHIP_ROW_SIDEBAR)}
      >
        <ToggleGroupItem value="all" className={cn(CHIP, !embedded && CHIP_SIDEBAR)}>
          {active.length}社まとめて
        </ToggleGroupItem>
        {active.map((w) => (
          <ToggleGroupItem key={w.id} value={w.id} className={cn(CHIP, !embedded && CHIP_SIDEBAR)}>
            {w.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )

  const body = (
    <>
      <Card>
        <CardHeader>
          <CardTitle>
            <span className="type-num">{rows.length}</span>品目
          </CardTitle>
          <CardDescription>
            「使わない」にした物品は入りません ・ {last ? `前回の出力 ${monthDayJa(last)}` : "まだ出力していません"}
            {fresh.length ? ` ・ そのあとに追加した ${fresh.length}品目は備考に「新規」と入ります` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button size="lg" className="h-12 w-full touch:h-16 sm:w-auto" onClick={exportCsv} disabled={!rows.length}>
            <HugeiconsIcon icon={Download04Icon} strokeWidth={2} data-icon="inline-start" />
            CSVを出力する
          </Button>
        </CardContent>
      </Card>
      {noJan.length ? (
        <section className="flex flex-col gap-3">
          <SectionHead title={`JANコードが未登録の物品 ${noJan.length}品目`} />
          <p className="type-caption px-1">卸業者が照合しやすいよう、入れておくと確実です</p>
          <RowCard>
            {noJan.map((p) => (
              <AdminProductRow
                key={p.id}
                product={productTile(p)}
                description={
                  <>
                    <span className="type-num">{p.id}</span>
                    {p.spec ? ` ・ ${p.spec}` : ""}
                  </>
                }
                end={
                  <Button variant="outline" size="sm" onClick={() => openEditProduct(p.id)} aria-label={`${p.name}のJANコードを入れる`}>
                    <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} data-icon="inline-start" />
                    入れる
                  </Button>
                }
              />
            ))}
          </RowCard>
        </section>
      ) : null}
      <AdminNote>
        出力したCSVはExcelで開けます。卸業者が単価を入れて返したら、「見積の取り込み」で読むと、各社の単価が入ります（発注先は変わりません）（内科_仕入先決定 のExcelの「見積」シートとも列の並びが同じです）。
      </AdminNote>
    </>
  )

  if (embedded)
    return (
      <div className="flex flex-col gap-(--page-gap)">
        {chips}
        {body}
      </div>
    )
  return <SidebarLayout aside={chips}>{body}</SidebarLayout>
}
