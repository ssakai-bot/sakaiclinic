"use client"

// 見積の取り込み（元のアプリの vImport と同じ）。卸業者が単価を入れて返した CSV を読み、
// 物品ごとの各社単価を入れ替える（発注先は変えない）。反映する前に、変わる物・怪しい物を並べて見せる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowUp01Icon, FileImportIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { AdminNote, AdminProductRow, RowCard } from "@/components/app/list-rows"
import { SectionHead } from "@/components/app/section-head"
import { useSheets } from "@/components/app/sheets/sheets-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { monthDayJa } from "@/lib/domain/dates"
import { applyQuote } from "@/lib/domain/master"
import { planQuote, readQuoteTexts, type QuoteImport, type QuotePlanRow } from "@/lib/domain/quote"
import { useStore } from "@/lib/store/store"
import { productTile } from "@/lib/view/product-image"
import { statsQuoteName } from "@/lib/view/stats"
import { personName } from "@/lib/view/user-name"

/** Excel で保存し直すと Shift_JIS になることが多いので、UTF-8 で読めなければ Shift_JIS で読む */
async function readText(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "")
  } catch {
    return new TextDecoder("shift_jis").decode(buf)
  }
}

const yen = (v: number | null) => (v == null ? "未登録" : `${v.toLocaleString("ja-JP")}円`)

interface Loaded {
  imp: QuoteImport
  plan: QuotePlanRow[]
  name: string
}

export function ImportScreen() {
  const { state } = useStore()
  const [loaded, setLoaded] = React.useState<Loaded | null>(null)
  const [busy, setBusy] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const load = async (files: File[]) => {
    setBusy(true)
    try {
      const texts = await Promise.all(files.map(async (f) => ({ name: f.name, text: await readText(f) })))
      const imp = readQuoteTexts(state, texts)
      const d = new Date()
      setLoaded({ imp, plan: planQuote(state, imp), name: `${d.getFullYear()}年${d.getMonth() + 1}月 見積` })
      window.scrollTo(0, 0)
    } catch (e) {
      toast.error("ファイルを読めませんでした", { description: e instanceof Error ? e.message : undefined })
    } finally {
      setBusy(false)
    }
  }

  if (loaded) return <ImportResult loaded={loaded} onName={(name) => setLoaded({ ...loaded, name })} onReset={() => setLoaded(null)} />

  const log = [...(state.quoteLog ?? [])].reverse()
  return (
    <div className="flex flex-col gap-(--page-gap)">
      <Card>
        <CardHeader>
          <CardTitle>見積のCSVを選ぶ</CardTitle>
          <CardDescription>
            卸業者が単価を入れて返したCSVを選んでください。業者ごとのファイルを<b>まとめて選べます</b>
            （全社まとめた1つのファイルでも読めます）。
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            multiple
            hidden
            aria-label="見積のCSVを選ぶ"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ""
              if (files.length) void load(files)
            }}
          />
          <Button size="lg" className="h-12 w-full touch:h-16 sm:w-auto sm:self-start" disabled={busy} onClick={() => fileRef.current?.click()}>
            <HugeiconsIcon icon={FileImportIcon} strokeWidth={2} data-icon="inline-start" />
            {busy ? "読んでいます…" : "CSVを選ぶ"}
          </Button>
          <p className="type-caption">
            「見積依頼データの出力」で出したCSVと同じ形（見出し：JANコード・商品名・各社の単価・備考）なら読めます。物品は備考の品目IDで、なければJANコードで探します。Excelのファイル（.xlsx）は「CSV」で保存し直してから選んでください。
          </p>
        </CardContent>
      </Card>
      {log.length ? (
        <section className="flex flex-col gap-3">
          <SectionHead title="これまでの取り込み" />
          <RowCard>
            {log.map((l) => (
              <Item key={l.at} size="sm">
                <ItemContent>
                  <ItemTitle>{l.name}</ItemTitle>
                  <ItemDescription>
                    {monthDayJa(l.at)} ・ {personName(state, l.by) ?? "—"} ・ {l.items}品目
                    {l.whChanged ? ` ・ 発注先の変更 ${l.whChanged}品目` : ""}
                  </ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </RowCard>
        </section>
      ) : (
        <AdminNote>今の単価は「{statsQuoteName(state)}」です。</AdminNote>
      )}
    </div>
  )
}

function PlanSection({
  title,
  note,
  rows,
  describe,
}: {
  title: string
  note?: string
  rows: QuotePlanRow[]
  describe: (x: QuotePlanRow) => React.ReactNode
}) {
  if (!rows.length) return null
  return (
    <section className="flex flex-col gap-3">
      <SectionHead title={`${title} ${rows.length}品目`} note={note} />
      <RowCard>
        {rows.map((x) => (
          <AdminProductRow
            key={x.product.id}
            product={productTile(x.product)}
            description={
              <>
                <span className="type-num">{x.product.id}</span> ・ {describe(x)}
              </>
            }
          />
        ))}
      </RowCard>
    </section>
  )
}

function ImportResult({ loaded, onName, onReset }: { loaded: Loaded; onName: (n: string) => void; onReset: () => void }) {
  const { state, me, edit } = useStore()
  const { confirm, close } = useSheets()
  const [showMissing, setShowMissing] = React.useState(false)
  const { imp, plan, name } = loaded
  const wn = (id: string) => state.wholesalers.find((w) => w.id === id)?.name ?? id

  const up = plan.filter((x) => x.priceChanged)
  const lost = plan.filter((x) => x.inFile && x.nQ && x.newPrice == null)
  const cheaper = plan.filter((x) => x.cheaper)
  const none = plan.filter((x) => x.inFile && !x.nQ)
  const one = plan.filter((x) => x.nQ === 1)
  const odd = plan.filter((x) => x.odd)
  const miss = plan.filter((x) => !x.inFile)
  const inFile = plan.filter((x) => x.inFile)
  const notRead = state.wholesalers.filter((w) => w.active && !imp.seenWh.includes(w.id)).map((w) => w.name)
  const quotes = (x: QuotePlanRow) =>
    state.wholesalers
      .filter((w) => x.quote[w.id] != null)
      .map((w) => `${w.name} ${yen(x.quote[w.id])}`)
      .join(" ・ ") || "見積なし"

  const apply = () => {
    const finalName = name.trim() || loaded.name
    confirm({
      title: "見積を反映しますか",
      description: `ファイルに入っていた ${inFile.length}品目の単価を「${finalName}」に更新します。発注先は変わりません。発注済みの注文はそのままです。`,
      okLabel: "反映する",
      onOk: () => {
        close()
        edit((s) =>
          applyQuote(s, {
            items: inFile.map((x) => ({ pid: x.product.id, quote: x.quote, wh: x.wh })),
            log: { name: finalName, at: new Date().toISOString(), by: me.id, items: inFile.length, whChanged: 0 },
          })
        )
        toast(`「${finalName}」を反映しました`)
        onReset()
      },
    })
  }

  return (
    <div className="flex flex-col gap-(--page-gap)">
      <section className="flex flex-col gap-3">
        <SectionHead title="読み込んだファイル" />
        <RowCard>
          {imp.fileInfo.map((f, i) => (
            <Item key={`${f.name}-${i}`} size="sm">
              <ItemContent className="min-w-0">
                <ItemTitle className="max-w-full">
                  <span className="min-w-0 truncate">{f.name}</span>
                </ItemTitle>
                <ItemDescription className={f.err ? "text-status-low" : undefined}>
                  {f.err ?? `${f.rows}品目 ・ ${(f.whs ?? []).join("・")}の単価`}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </RowCard>
      </section>
      <AdminNote>
        今回の単価：<b>{imp.seenWh.map(wn).join("・") || "なし"}</b>。{notRead.length ? `${notRead.join("・")}の単価は前回のままです。` : ""}
        読み込んだ業者の列が空欄の物品は「その業者の見積なし」になります。<b>発注先は変わりません</b>。
      </AdminNote>
      <PlanSection
        title="単価が変わる"
        note="発注先の卸の単価です"
        rows={up}
        describe={(x) => (
          <>
            {wn(x.wh)} {yen(x.oldPrice)} → <b>{yen(x.newPrice)}</b>
          </>
        )}
      />
      <PlanSection
        title="ほかの卸のほうが安い"
        note="発注先は変えません。変えるときは、物品の編集で直してください"
        rows={cheaper}
        describe={(x) => (
          <>
            発注先 {wn(x.wh)} {yen(x.newPrice)} ／{" "}
            <b>
              {wn(x.cheaper!.wh)} {yen(x.cheaper!.price)}
            </b>
          </>
        )}
      />
      <PlanSection title="発注先の卸に見積がない" note="発注先は変えません。単価は未登録になります" rows={lost} describe={quotes} />
      <PlanSection title="桁が怪しい" note="最高値が最安値の3倍を超えています。卸業者に確認してください" rows={odd} describe={quotes} />
      <PlanSection title="見積が1社だけ" rows={one} describe={quotes} />
      <PlanSection title="どこも見積なし" note="発注先は変えません" rows={none} describe={(x) => `今の発注先 ${wn(x.product.wh)} のまま`} />
      {miss.length ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <SectionHead title={`ファイルに入っていない物品 ${miss.length}品目`} />
            <Button variant="ghost" size="sm" onClick={() => setShowMissing((v) => !v)} aria-expanded={showMissing}>
              {showMissing ? "とじる" : "一覧を見る"}
              <HugeiconsIcon icon={showMissing ? ArrowUp01Icon : ArrowDown01Icon} strokeWidth={2} data-icon="inline-end" />
            </Button>
          </div>
          <p className="type-caption px-1">単価も発注先も変えません</p>
          {showMissing ? (
            <RowCard>
              {miss.map((x) => (
                <AdminProductRow key={x.product.id} product={productTile(x.product)} description={x.product.spec || x.product.id} />
              ))}
            </RowCard>
          ) : null}
        </section>
      ) : null}
      {imp.unmatched.length ? (
        <section className="flex flex-col gap-3">
          <SectionHead title={`物品が見つからなかった行 ${imp.unmatched.length}行`} />
          <p className="type-caption px-1">備考の品目IDとJANコードのどちらも合いませんでした</p>
          <RowCard>
            {imp.unmatched.map((u, i) => (
              <Item key={i} size="sm">
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full">
                    <span className="min-w-0 truncate">{u.name || "（商品名なし）"}</span>
                  </ItemTitle>
                  <ItemDescription>
                    {u.file} ・ {u.id || "品目IDなし"} ・ {u.jan || "JANなし"}
                  </ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </RowCard>
        </section>
      ) : null}
      {imp.bad.length ? (
        <section className="flex flex-col gap-3">
          <SectionHead title={`数字として読めなかった単価 ${imp.bad.length}件`} note="この単価は取り込みません" />
          <RowCard>
            {imp.bad.map((b, i) => (
              <Item key={i} size="sm">
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full">
                    <span className="min-w-0 truncate">{b.name}</span>
                  </ItemTitle>
                  <ItemDescription>
                    {wn(b.wid)} ・ 「{b.raw}」
                  </ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </RowCard>
        </section>
      ) : null}
      <Card size="sm">
        <CardContent className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="imp-name">見積の名前</FieldLabel>
            <Input id="imp-name" value={name} maxLength={40} onChange={(e) => onName(e.target.value)} />
            <FieldDescription>物品の詳細や統計に「○○：アルフレッサ 1,575円…」と出ます</FieldDescription>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="lg" className="h-12 touch:h-16" onClick={onReset}>
              やり直す
            </Button>
            <Button size="lg" className="h-12 touch:h-16" disabled={!imp.seenWh.length} onClick={apply}>
              この内容で反映する
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
