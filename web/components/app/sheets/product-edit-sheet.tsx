"use client"

// 物品の編集・追加（元のアプリの shEditProd / saveProd と同じ中身。管理者だけ）。
// 写真（選ぶと 240px に小さくして保存）・品名・規格・メーカー・JAN・分類・いつもの卸業者・単位・定数・いつもの発注数・
// 卸業者ごとの見積単価・期限の対象・使っている・メモ。
// 新しく足すとき、同じ物（JAN か品名が同じ）が「使わない」にあれば、使い直すか別の物として足すかを選ぶ。
// 「バーコードを読む」は、写真から JAN を読み、登録済みならその物品を案内し、発注先リストにあれば項目を入れる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, BarCode01Icon, Camera01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { readJanFromPhoto } from "@/lib/barcode-reader"
import { findInactiveDuplicate, nextProductId, patchProducts, type ProductFields } from "@/lib/domain/master"
import type { Product } from "@/lib/domain/types"
import { useSimple, useStore } from "@/lib/store/store"
import { findInCatalog } from "@/lib/supabase/catalog"
import { LOGIN_ENABLED } from "@/lib/supabase/config"
import { productTile } from "@/lib/view/product-image"

import { CautionIcon } from "../caution-icon"
import { ProductThumb } from "../product-thumb"
import { useSheets } from "./sheets-context"

/** 写真を長い辺 240px の JPEG（data URL）にする。白い背景（透過 PNG の黒抜け防止） */
async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image()
      im.onload = () => resolve(im)
      im.onerror = () => reject(new Error("load"))
      im.src = url
    })
    const k = Math.min(1, 240 / Math.max(img.width, img.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(img.width * k)
    canvas.height = Math.round(img.height * k)
    const g = canvas.getContext("2d")
    if (!g) throw new Error("canvas")
    g.fillStyle = "#fff"
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/jpeg", 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** 入力欄の文字（数）。空は null */
function numOrNull(v: string, float = false): number | null {
  if (v.trim() === "") return null
  const n = float ? Number.parseFloat(v) : Number.parseInt(v, 10)
  return Number.isFinite(n) ? Math.max(0, n) : null
}

type Draft = {
  name: string
  spec: string
  maker: string
  jan: string
  cat: string
  wh: string
  unit: string
  par: string
  oqd: string
  quote: Record<string, string>
  track: boolean
  active: boolean
  note: string
}

function draftOf(p: Product | null, defaults: { cat: string; wh: string }): Draft {
  return {
    name: p?.name ?? "",
    spec: p?.spec ?? "",
    maker: p?.maker ?? "",
    jan: p?.jan ?? "",
    cat: p?.cat ?? defaults.cat,
    wh: p?.wh ?? defaults.wh,
    unit: p?.unit ?? "箱",
    par: p?.par != null ? String(p.par) : "",
    oqd: p?.oqd != null ? String(p.oqd) : "",
    quote: Object.fromEntries(Object.entries(p?.quote ?? {}).map(([w, v]) => [w, String(v)])),
    track: p?.track ?? false,
    active: p?.active ?? true,
    note: p?.note ?? "",
  }
}

/** バーコードを読んだ結果。画面の知らせに使う */
type Scan =
  | { kind: "reading" }
  | { kind: "registered"; product: Product; jan: string }
  | { kind: "filled" | "unknown" | "read"; jan: string }
  | { kind: "none" | "error" }

export function ProductEditSheet({ pid }: { pid: string | null }) {
  const { state, saveProduct, edit } = useStore()
  // シンプル表示は定数を使わないので、入力欄を出さない（入っている値はそのまま保存する）
  const simple = useSimple()
  const { close, openEditProduct } = useSheets()
  const product = pid ? (state.products.find((p) => p.id === pid) ?? null) : null
  // 新しい物品の ID は開いた時点で決める（開いている間に変わらない）
  const [newId] = React.useState(() => nextProductId(state))
  const [draft, setDraft] = React.useState(() =>
    draftOf(product, { cat: state.categories[0]?.id ?? "c1", wh: state.wholesalers[0]?.id ?? "W-001" })
  )
  const [photo, setPhoto] = React.useState<string | null>(null)
  const [tried, setTried] = React.useState(false)
  // 新しく足そうとした物と同じ物が「使わない」にあったとき
  const [duplicate, setDuplicate] = React.useState<Product | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [scan, setScan] = React.useState<Scan | null>(null)
  const barcodeRef = React.useRef<HTMLInputElement>(null)
  const cameraRef = React.useRef<HTMLInputElement>(null)

  if (pid && !product) return <p className="type-body">この物品は見つかりませんでした。</p>

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const nameError = tried && !draft.name.trim()
  // 単価を入れる卸業者：使っている業者と、使っていなくても単価が入っている業者
  const quoteWholesalers = state.wholesalers.filter((w) => w.active || draft.quote[w.id] != null)
  const preview = productTile({ id: pid ?? newId, name: draft.name || "（品名）", img: photo ?? product?.img ?? "", cat: draft.cat })

  const fields = (): ProductFields => {
    const quote: Record<string, number> = {}
    for (const [w, v] of Object.entries(draft.quote)) {
      const n = numOrNull(v, true)
      if (n != null) quote[w] = n
    }
    return {
      name: draft.name.trim(),
      spec: draft.spec.trim(),
      maker: draft.maker.trim(),
      jan: draft.jan.replace(/\D/g, ""),
      cat: draft.cat,
      wh: draft.wh,
      unit: draft.unit.trim() || "個",
      quote,
      par: numOrNull(draft.par, true),
      oqd: numOrNull(draft.oqd),
      track: draft.track,
      active: draft.active,
      note: draft.note.trim(),
    }
  }

  const commit = (f: ProductFields) => {
    const id = saveProduct({ id: pid, newId, fields: f, photo })
    close()
    toast(`${f.name} を保存しました`)
    return id
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    const f = fields()
    if (!f.name) return
    if (!pid && f.active) {
      const dup = findInactiveDuplicate(state, f)
      if (dup) {
        setDuplicate(dup)
        return
      }
    }
    commit(f)
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    try {
      setPhoto(await shrinkPhoto(file))
    } catch {
      toast.error("この写真は読み込めませんでした", { description: "JPEG か PNG を選んでください。" })
    }
  }

  const readBarcode = async (file: File | undefined) => {
    if (!file) return
    setScan({ kind: "reading" })
    try {
      const jan = await readJanFromPhoto(file)
      if (!jan) return setScan({ kind: "none" })
      set("jan", jan)
      const registered = state.products.find((p) => p.jan === jan && p.id !== pid)
      if (registered) return setScan({ kind: "registered", product: registered, jan })
      // 直すときは JAN だけを入れる（いまの内容は上書きしない）
      if (pid || !LOGIN_ENABLED) return setScan({ kind: "read", jan })
      const item = await findInCatalog(jan)
      if (!item) return setScan({ kind: "unknown", jan })
      setDraft((d) => ({
        ...d,
        jan,
        name: item.name,
        spec: item.spec || d.spec,
        maker: item.maker || d.maker,
        wh: item.wh ?? d.wh,
        quote: { ...d.quote, ...Object.fromEntries(Object.entries(item.quote).map(([w, v]) => [w, String(v)])) },
      }))
      setScan({ kind: "filled", jan })
    } catch {
      setScan({ kind: "error" })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FieldGroup>
        {/* バーコードの写真から入力 */}
        <Field>
          {/* 指で操作する端末（スマホ・タブレット）は、カメラをそのまま起動するボタンを先に出す */}
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              size="lg"
              className="hidden touch:inline-flex touch:h-12"
              disabled={scan?.kind === "reading"}
              onClick={() => cameraRef.current?.click()}
            >
              <HugeiconsIcon icon={BarCode01Icon} strokeWidth={2} data-icon="inline-start" />
              {scan?.kind === "reading" ? "読んでいます…" : "カメラでバーコードを撮る"}
            </Button>
            <Button type="button" variant="outline" disabled={scan?.kind === "reading"} onClick={() => barcodeRef.current?.click()}>
              <HugeiconsIcon icon={BarCode01Icon} strokeWidth={2} data-icon="inline-start" className="touch:hidden" />
              <span className="touch:hidden">{scan?.kind === "reading" ? "読んでいます…" : "バーコードの写真から入力"}</span>
              <span className="hidden touch:inline">撮ってある写真から選ぶ</span>
            </Button>
          </div>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-label="カメラでバーコードを撮る"
            onChange={(e) => {
              void readBarcode(e.target.files?.[0])
              e.target.value = ""
            }}
          />
          <input
            ref={barcodeRef}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-label="バーコードの写真"
            onChange={(e) => {
              void readBarcode(e.target.files?.[0])
              e.target.value = ""
            }}
          />
          <FieldDescription>バーコードが大きく写るようにします。写真はどこにも送りません</FieldDescription>
        </Field>
        {scan && scan.kind !== "reading" ? (
          <Alert variant={scan.kind === "filled" || scan.kind === "read" ? "default" : "warn"} role="status">
            <HugeiconsIcon icon={scan.kind === "filled" || scan.kind === "read" ? BarCode01Icon : Alert02Icon} strokeWidth={2} />
            <AlertTitle>
              {scan.kind === "registered"
                ? "この品は登録済みです"
                : scan.kind === "filled"
                  ? "発注先リストから入力しました"
                  : scan.kind === "unknown"
                    ? "発注先リストにない品です"
                    : scan.kind === "read"
                      ? "JANコードを入れました"
                      : "バーコードを読めませんでした"}
            </AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              <span>
                {scan.kind === "registered"
                  ? `${scan.product.name}（${scan.product.id}${scan.product.spec ? ` ・ ${scan.product.spec}` : ""}${scan.product.active ? "" : " ・ 使わない"}）`
                  : scan.kind === "filled"
                    ? "内容を確かめて、分類と単位を選んでから保存してください。"
                    : scan.kind === "unknown"
                      ? "JANコードだけ入れました。品名などを入れてください。"
                      : scan.kind === "read"
                        ? scan.jan
                        : "明るい所で、バーコード全体が大きく写るように撮り直してください。"}
              </span>
              {scan.kind === "registered" ? (
                <span>
                  <Button type="button" variant="outline" onClick={() => openEditProduct(scan.product.id)}>
                    その物品を開く
                  </Button>
                </span>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}

        {/* 写真：左に今の写真、右に選ぶボタン */}
        <Field>
          <FieldLabel>写真</FieldLabel>
          <div className="flex items-center gap-4">
            <ProductThumb product={preview} variant="row" className="size-24 ring-1 ring-foreground/10" />
            <div className="flex flex-col gap-1.5">
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                <HugeiconsIcon icon={Camera01Icon} strokeWidth={2} data-icon="inline-start" />
                写真を選ぶ
              </Button>
              <FieldDescription>箱や袋の写真を選ぶと、小さくして保存します</FieldDescription>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-label="写真を選ぶ"
              onChange={(e) => {
                void pickPhoto(e.target.files?.[0])
                e.target.value = ""
              }}
            />
          </div>
        </Field>

        <Field data-invalid={nameError || undefined}>
          <FieldLabel htmlFor="pe-name">品名</FieldLabel>
          <Input
            id="pe-name"
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            aria-invalid={nameError || undefined}
          />
          {nameError ? (
            <FieldError>
              <CautionIcon />
              品名を入れてください
            </FieldError>
          ) : null}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="pe-spec">規格</FieldLabel>
            <Input id="pe-spec" value={draft.spec} placeholder="例：20mL 50本" onChange={(e) => set("spec", e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="pe-maker">メーカー</FieldLabel>
            <Input id="pe-maker" value={draft.maker} onChange={(e) => set("maker", e.target.value)} />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="pe-jan">JANコード</FieldLabel>
          <Input
            id="pe-jan"
            inputMode="numeric"
            maxLength={14}
            className="type-num"
            value={draft.jan}
            placeholder="箱のバーコードの下の13けた"
            onChange={(e) => set("jan", e.target.value)}
          />
          <FieldDescription>見積依頼のデータに入ります。卸業者はこの番号で商品を照合します</FieldDescription>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="pe-cat">分類</FieldLabel>
            <Select value={draft.cat} onValueChange={(v) => set("cat", v)}>
              <SelectTrigger id="pe-cat" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[...state.categories]
                  .sort((a, b) => a.sort - b.sort)
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="pe-wh">いつもの卸業者</FieldLabel>
            <Select value={draft.wh} onValueChange={(v) => set("wh", v)}>
              <SelectTrigger id="pe-wh" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.wholesalers.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="pe-unit">数える単位</FieldLabel>
            <Input id="pe-unit" value={draft.unit} placeholder="箱・本・袋" onChange={(e) => set("unit", e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="pe-id">物品ID</FieldLabel>
            <Input id="pe-id" className="type-num" value={pid ?? newId} disabled />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {simple ? null : (
            <Field>
              <FieldLabel htmlFor="pe-par">定数</FieldLabel>
              <Input
                id="pe-par"
                type="number"
                inputMode="decimal"
                min={0}
                step={0.5}
                className="type-num"
                value={draft.par}
                placeholder="未設定"
                onChange={(e) => set("par", e.target.value)}
              />
              <FieldDescription>この数を下回ったら「少ない」</FieldDescription>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="pe-oqd">いつもの発注数</FieldLabel>
            <Input
              id="pe-oqd"
              type="number"
              inputMode="numeric"
              min={1}
              className="type-num"
              value={draft.oqd}
              placeholder="未設定"
              onChange={(e) => set("oqd", e.target.value)}
            />
          </Field>
        </div>

        <FieldSet>
          <FieldLegend variant="label">
            見積単価（円 ／ {draft.unit.trim() || "個"}）
          </FieldLegend>
          <div className="grid grid-cols-2 gap-3">
            {quoteWholesalers.map((w) => (
              <Field key={w.id}>
                <FieldLabel htmlFor={`pe-q-${w.id}`} className="font-normal text-muted-foreground">
                  {w.name}
                </FieldLabel>
                <Input
                  id={`pe-q-${w.id}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className="type-num"
                  value={draft.quote[w.id] ?? ""}
                  placeholder="未登録"
                  onChange={(e) => setDraft((d) => ({ ...d, quote: { ...d.quote, [w.id]: e.target.value } }))}
                />
              </Field>
            ))}
          </div>
          <FieldDescription>いつもの卸業者の単価が「仕入単価」になります</FieldDescription>
        </FieldSet>

        <Field orientation="horizontal">
          <Checkbox id="pe-track" checked={draft.track} onCheckedChange={(v) => set("track", v === true)} />
          <FieldContent>
            <FieldLabel htmlFor="pe-track">使用期限を入れる</FieldLabel>
            <FieldDescription>納品・棚卸しで期限を記録し、ホームの「期限間近」に出します</FieldDescription>
          </FieldContent>
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="pe-active" checked={draft.active} onCheckedChange={(v) => set("active", v === true)} />
          <FieldContent>
            <FieldLabel htmlFor="pe-active">使っている</FieldLabel>
            <FieldDescription>外すと一覧から隠れます（消えません。あとで戻せます）</FieldDescription>
          </FieldContent>
        </Field>

        <Field>
          <FieldLabel htmlFor="pe-note">メモ</FieldLabel>
          <Input id="pe-note" value={draft.note} onChange={(e) => set("note", e.target.value)} />
        </Field>
      </FieldGroup>

      {duplicate ? (
        <Alert variant="warn">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>同じ物品が「使わない」にあります</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              {duplicate.name}（{duplicate.id}
              {duplicate.spec ? ` ・ ${duplicate.spec}` : ""}）。「使い直す」と、定数や履歴を引き継いで元に戻ります。規格が変わったなど別の物なら「別の物として登録」を選んでください。
            </span>
            <span className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => {
                  edit((s) => patchProducts(s, [duplicate.id], { active: true }))
                  toast(`${duplicate.name} を使う物品に戻しました。内容を確認してください`)
                  openEditProduct(duplicate.id)
                }}
              >
                使い直す
              </Button>
              <Button type="button" variant="outline" onClick={() => commit(fields())}>
                別の物として登録
              </Button>
            </span>
          </AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" size="lg" className="h-12 w-full touch:h-16">
        保存する
      </Button>
    </form>
  )
}
