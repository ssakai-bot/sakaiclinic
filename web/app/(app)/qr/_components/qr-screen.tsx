"use client"

// QRラベルの印刷（元のアプリの vQr と同じ）。物品の棚や箱に貼る QR。
// スマホで読むと、その物品を1つ「使った」として登録する（アドレスの ?use= をホームで受け取る）。
// 形は「写真つき一覧表（A4）」か「QRだけのラベル」。印刷はブラウザの印刷（上の帯・操作の部品は印刷しない）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, PrinterIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { CHIP, CHIP_ROW, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { AdminNote } from "@/components/app/list-rows"
import { ProductThumb } from "@/components/app/product-thumb"
import { QrSvg } from "@/components/app/qr-svg"
import { SidebarCaption, SidebarLayout } from "@/components/app/sidebar-layout"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { patchSettings } from "@/lib/domain/master"
import { appBase, qrAddrOk, qrUrl } from "@/lib/domain/qr"
import { useStore } from "@/lib/store/store"
import { productTile } from "@/lib/view/product-image"

type Mode = "sheet" | "label"

// いま開いているサイトのアドレス（サーバーで作るときは空。ブラウザで読み直す）
const noSubscribe = () => () => {}
function useOrigin(): string {
  return React.useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => ""
  )
}

export function QrScreen() {
  const { state, edit } = useStore()
  const origin = useOrigin()
  const [mode, setMode] = React.useState<Mode>("sheet")
  const [cat, setCat] = React.useState("all")
  const base = origin ? appBase(state.settings.appUrl, origin) : ""
  const [draft, setDraft] = React.useState<string | null>(null)
  const ok = base ? qrAddrOk(base) : true

  const cats = [...state.categories].sort((a, b) => a.sort - b.sort)
  const catSort = new Map(cats.map((c) => [c.id, c.sort]))
  const list = state.products
    .filter((p) => p.active && (cat === "all" || p.cat === cat))
    .sort((a, b) => (catSort.get(a.cat) ?? 99) - (catSort.get(b.cat) ?? 99) || a.id.localeCompare(b.id))

  const setUrl = () => {
    const v = (draft ?? base).trim()
    edit((s) => patchSettings(s, { appUrl: v || undefined }))
    setDraft(null)
    toast("QRに入れるアドレスを保存しました")
  }
  const clearUrl = () => {
    edit((s) => patchSettings(s, { appUrl: undefined }))
    setDraft(null)
  }

  return (
    <SidebarLayout
      className="print:block"
      aside={
        <div className="flex min-w-0 flex-col gap-(--page-gap) print:hidden lg:gap-6">
          <AdminNote>
            各物品の棚や箱に貼るQRです。物品のQRをスマホで読むと、1つ使用として在庫数から引かれます。印刷して切り分けて貼ってください。
          </AdminNote>
          <div className="flex min-w-0 flex-col gap-2">
            <SidebarCaption>印刷の形</SidebarCaption>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="印刷の形"
              value={mode}
              onValueChange={(v) => v && setMode(v as Mode)}
              className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
            >
              <ToggleGroupItem value="sheet" className={cn(CHIP, CHIP_SIDEBAR)}>
                写真つき一覧表（A4）
              </ToggleGroupItem>
              <ToggleGroupItem value="label" className={cn(CHIP, CHIP_SIDEBAR)}>
                QRだけのラベル
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <SidebarCaption>分類</SidebarCaption>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="分類"
              value={cat}
              onValueChange={(v) => v && setCat(v)}
              className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
            >
              <ToggleGroupItem value="all" className={cn(CHIP, CHIP_SIDEBAR)}>
                すべて
              </ToggleGroupItem>
              {cats.map((c) => (
                <ToggleGroupItem key={c.id} value={c.id} className={cn(CHIP, CHIP_SIDEBAR)}>
                  {c.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <Button
            size="lg"
            className="h-12 w-full touch:h-16"
            disabled={!ok || !list.length}
            onClick={() => window.print()}
          >
            <HugeiconsIcon icon={PrinterIcon} strokeWidth={2} data-icon="inline-start" />
            {list.length}品目を印刷する
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 print:hidden">
        <Field>
          <FieldLabel htmlFor="qr-app-url">QRに入れるアプリのアドレス</FieldLabel>
          <Input
            id="qr-app-url"
            type="url"
            inputMode="url"
            value={draft ?? base}
            onChange={(e) => setDraft(e.target.value)}
            className="type-num"
          />
          <FieldDescription>
            QRを標準カメラで読んだときに開くページです。初期値は、いま開いているアドレスです（公開したアプリで開けば自動で正しくなります）
          </FieldDescription>
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={setUrl} disabled={draft == null || draft.trim() === base}>
            このアドレスで作り直す
          </Button>
          {state.settings.appUrl ? (
            <Button variant="ghost" onClick={clearUrl}>
              いま開いているアドレスに戻す
            </Button>
          ) : null}
        </div>
        {!ok ? (
          <Alert variant="destructive">
            <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
            <AlertTitle>このアドレスのQRは、スマホでは開けません</AlertTitle>
            <AlertDescription>
              https で始まる、公開したアプリのアドレスにしてください。公開したアプリのページをパソコンで開いてこの画面を出せば、自動でそのアドレスになります。
            </AlertDescription>
          </Alert>
        ) : null}
      </div>

      {/* 印刷する中身。画面では白い紙のように見せる（ダークでも白） */}
      {base ? (
        mode === "sheet" ? (
          <div className="flex flex-col gap-2 rounded-lg bg-white p-3 text-neutral-900 print:rounded-none print:p-0">
            {cats.map((c) => {
              const ps = list.filter((p) => p.cat === c.id)
              if (!ps.length) return null
              return (
                <section key={c.id} className="flex flex-col gap-1.5">
                  <h3 className="mt-2 text-[15px] font-bold break-after-avoid print:mt-[3mm] print:mb-[1.5mm] print:text-[11pt]">
                    {c.name}
                  </h3>
                  <div className="grid gap-1.5 md:grid-cols-2 print:grid-cols-2 print:gap-1">
                    {ps.map((p) => (
                      <div
                        key={p.id}
                        className="flex break-inside-avoid items-center gap-2.5 rounded-lg border border-neutral-300 p-1.5 print:gap-[2.5mm] print:border-neutral-400 print:p-[1.5mm]"
                      >
                        <ProductThumb product={productTile(p)} variant="row" className="print:size-[20mm]" />
                        <div className="min-w-0 flex-1">
                          <b className="block text-[13px] leading-snug wrap-anywhere print:text-[9.5pt]">{p.name}</b>
                          {p.spec ? (
                            <span className="block text-[11px] text-neutral-600 wrap-anywhere print:text-[8pt]">{p.spec}</span>
                          ) : null}
                          <span className="block text-[11px] text-neutral-600 print:text-[8pt]">{p.id}</span>
                        </div>
                        <QrSvg text={qrUrl(base, p.id)} className="size-[76px] print:size-[23mm]" />
                      </div>
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5 rounded-lg bg-white p-3 text-neutral-900 print:grid-cols-4 print:gap-1.5 print:rounded-none print:p-0">
            {list.map((p) => (
              <div
                key={p.id}
                className="break-inside-avoid rounded-lg border border-neutral-300 p-2 text-center print:border-neutral-400"
              >
                <QrSvg text={qrUrl(base, p.id)} className="mx-auto mb-1 h-auto w-full max-w-30" />
                <b className="block text-xs leading-snug wrap-anywhere">{p.name}</b>
                <span className="block text-[10px] text-neutral-600">
                  {p.spec ? `${p.spec} ・ ` : ""}
                  {p.id}
                </span>
              </div>
            ))}
          </div>
        )
      ) : null}
    </SidebarLayout>
  )
}
