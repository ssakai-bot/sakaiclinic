"use client"

// 伝票の写真で入荷を登録する。写真を撮る → 端末の中で文字を読む（lib/ocr/note-ocr.ts）→
// 番号（JAN・型番・覚えた商品コード）から物品を見つける（lib/domain/delivery-note.ts）→ 確認の画面で直して登録。
// 数量は読めないので、発注のまだ届いていない数を最初に入れておく（無ければ1）。
// 物品が分からなかった番号は、ここで物品を選ぶと覚えて、次から自動で見つける（メディセオの商品コードなど）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Camera01Icon,
  Cancel01Icon,
  Image01Icon,
  PackageReceiveIcon,
  PlusSignIcon,
  RefreshIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { CautionIcon } from "@/components/app/caution-icon"
import { ProductThumb } from "@/components/app/product-thumb"
import { parseQty, QtyStepper } from "@/components/app/sheets/qty-stepper"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { monthDayJa } from "@/lib/domain/dates"
import {
  makeRow,
  noteScore,
  openOrderFor,
  readNote,
  RECENT_DAYS,
  type NoteRow,
  type NoteUnknown,
  type RecentReceipt,
} from "@/lib/domain/delivery-note"
import type { AppState } from "@/lib/domain/types"
import { readNoteImage, type OcrProgress } from "@/lib/ocr/note-ocr"
import { useStore } from "@/lib/store/store"
import { buildPickProducts } from "@/lib/view/product"
import { productTile } from "@/lib/view/product-image"
import { personName } from "@/lib/view/user-name"

/** 確認の画面で直している1行（数は入力の文字のまま持つ） */
interface EditRow extends NoteRow {
  qtyText: string
  expText: string
}

interface Review {
  wid: string | null
  rows: EditRow[]
  unknown: NoteUnknown[]
}

type Phase =
  | { kind: "pick" }
  | { kind: "reading"; progress: OcrProgress }
  | { kind: "review"; review: Review }

const NONE = "none"

function toEdit(r: NoteRow): EditRow {
  return { ...r, qtyText: String(r.qty), expText: r.exp ?? "" }
}

/** 発注の説明（「12/3 発注 2箱・アルフレッサ」） */
function orderText(s: AppState, orderId: string | null, unit: string): string {
  const o = orderId ? s.orders.find((x) => x.id === orderId) : null
  if (!o) return "発注なし（発注によらない入荷として登録）"
  const wn = s.wholesalers.find((w) => w.id === o.wid)?.name ?? "卸業者未設定"
  const rest = o.qty - o.rec
  return `${monthDayJa(o.ordAt)} 発注・${wn}・まだ届いていない数 ${rest}${unit}`
}

/** 最近の入荷の説明（「12月7日に2箱 入荷を登録済みです（堺）（12月3日 発注の分。発注は納品済み）」） */
function recentText(s: AppState, r: RecentReceipt, unit: string): string {
  const who = personName(s, r.by)
  const o = r.orderId ? s.orders.find((x) => x.id === r.orderId) : null
  const of = o
    ? `（${monthDayJa(o.ordAt)} 発注の分。発注は${o.status}）`
    : "（発注によらない入荷）"
  return `${monthDayJa(r.at)}に${r.qty}${unit} 入荷を登録済みです${who ? `（${who}）` : ""}${of}`
}

export function ReceiveNoteScreen() {
  const { state, addReceive, cancel, edit } = useStore()
  const [phase, setPhase] = React.useState<Phase>({ kind: "pick" })
  const [photo, setPhoto] = React.useState<string | null>(null)
  const [tried, setTried] = React.useState(false)
  // 物品を選ぶ欄を開いている対象（分からなかった番号、または手で足す null）。閉じているときは undefined
  const [picking, setPicking] = React.useState<NoteUnknown | null | undefined>(
    undefined
  )
  const cameraRef = React.useRef<HTMLInputElement>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const seq = React.useRef(0)

  const startOver = () => {
    if (photo) URL.revokeObjectURL(photo)
    setPhoto(null)
    setTried(false)
    setPicking(undefined)
    setPhase({ kind: "pick" })
  }

  const read = async (file: File | undefined) => {
    if (!file) return
    if (photo) URL.revokeObjectURL(photo)
    setPhoto(URL.createObjectURL(file))
    setTried(false)
    setPicking(undefined)
    setPhase({
      kind: "reading",
      progress: { stage: "写真を開いています", ratio: null },
    })
    try {
      const today = new Date()
      const r = await readNoteImage(
        file,
        (x) => noteScore(readNote(state, x.text, today), x.confidence),
        (progress) => setPhase({ kind: "reading", progress })
      )
      const note = readNote(state, r.text, today)
      setPhase({
        kind: "review",
        review: {
          wid: note.wid,
          rows: note.rows.map(toEdit),
          unknown: note.unknown,
        },
      })
      window.scrollTo(0, 0)
    } catch (e) {
      toast.error("写真を読めませんでした", {
        description:
          e instanceof Error
            ? e.message
            : "インターネットにつながっているか確かめて、もう一度試してください",
      })
      setPhase({ kind: "pick" })
    }
  }

  const fileInputs = (
    <>
      {/* capture：スマホではカメラがすぐ開く。PC では写真を選ぶ */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ""
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ""
        }}
      />
    </>
  )

  if (phase.kind === "pick")
    return (
      <div className="flex flex-col gap-(--page-gap)">
        {fileInputs}
        <Card>
          <CardHeader>
            <CardTitle>伝票を撮る</CardTitle>
            <CardDescription>
              伝票（仕切書・納品書）の写真から、届いた物品と使用期限を読み取ります。読み取った結果を確かめて、直してから登録します。
              写真はこの端末の中だけで読み、どこにも送りません。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button
              variant="receive"
              size="lg"
              className="h-12 w-full touch:h-16"
              onClick={() => cameraRef.current?.click()}
            >
              <HugeiconsIcon
                icon={Camera01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              カメラで撮る
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => fileRef.current?.click()}
            >
              <HugeiconsIcon
                icon={Image01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              撮った写真を選ぶ
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>うまく読むコツ</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex list-disc flex-col gap-1 pl-5 type-body">
              <li>スマホを横向きにして、伝票を画面いっぱいに入れる</li>
              <li>真上から撮る（斜めだと文字がゆがむ）</li>
              <li>影や光の反射がかからないようにする</li>
              <li>
                撮る前に、画面の伝票のところを1回タップしてピントを合わせる
              </li>
            </ul>
            <p className="mt-3 type-caption">
              品名や数量の文字は読めないことが多いので、JAN・型番などの番号から物品を見つけます。数量は、発注のまだ届いていない数を最初に入れておきます。
            </p>
            <p className="mt-2 type-caption">
              {RECENT_DAYS}
              日以内に入荷を登録した物品（手で「納品登録」した物も）は、二重に登録しないよう「登録しない」で始まります。
            </p>
          </CardContent>
        </Card>
      </div>
    )

  if (phase.kind === "reading") {
    const pct =
      phase.progress.ratio == null
        ? null
        : Math.round(phase.progress.ratio * 100)
    return (
      <div className="flex flex-col gap-(--page-gap)">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-6">
            <Spinner className="size-8" />
            <p className="text-center type-body">{phase.progress.stage}</p>
            {pct == null ? null : (
              <div
                className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-primary transition-[width]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
            <p className="text-center type-caption">
              スマホでは1枚に10〜30秒ほどかかります。
            </p>
          </CardContent>
        </Card>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- 撮ったばかりの写真（blob）をそのまま見せる
          <img
            src={photo}
            alt="撮った伝票"
            className="max-h-80 w-full rounded-lg border object-contain"
          />
        ) : null}
      </div>
    )
  }

  const review = phase.review
  const setReview = (next: Review) => setPhase({ kind: "review", review: next })
  const setRow = (key: string, patch: Partial<EditRow>) =>
    setReview({
      ...review,
      rows: review.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    })

  // 卸業者を直したら、まだ結びつけた発注を選び直す（その卸の発注を先に）
  const setWid = (wid: string | null) =>
    setReview({
      ...review,
      wid,
      rows: review.rows.map((r) => {
        const o = openOrderFor(state, r.pid, wid)
        return {
          ...r,
          orderId: o?.id ?? null,
          qtyText: String(o ? o.qty - o.rec : 1),
          skip: r.recent.length > 0 && !o,
        }
      }),
    })

  const choosePid = (row: EditRow, pid: string) => {
    const fresh = makeRow(
      state,
      {
        pid,
        candidates: row.candidates,
        code: row.code,
        how: row.how,
        exp: row.exp,
      },
      review.wid,
      row.key,
      new Date()
    )
    setRow(row.key, {
      pid,
      orderId: fresh.orderId,
      qtyText: String(fresh.qty),
      recent: fresh.recent,
      skip: fresh.skip,
    })
  }

  const pickProduct = (pid: string) => {
    const from = picking
    seq.current += 1
    const row = makeRow(
      state,
      { pid, code: from?.code ?? "", how: "manual", exp: from?.exp ?? null },
      review.wid,
      `m${seq.current}`,
      new Date()
    )
    setReview({
      ...review,
      rows: [...review.rows, toEdit(row)],
      unknown: from
        ? review.unknown.filter((u) => u.code !== from.code)
        : review.unknown,
    })
    setPicking(undefined)
  }

  const product = (pid: string) => state.products.find((p) => p.id === pid)

  // 「登録しない」にした行は、数・期限が空でも構わない
  const problems = review.rows.map((r) => {
    const p = product(r.pid)
    return {
      qty: !r.skip && parseQty(r.qtyText) == null,
      exp: !r.skip && !!p?.track && !r.expText,
    }
  })
  const hasProblem = problems.some((x) => x.qty || x.exp)
  const included = review.rows.filter((r) => !r.skip)

  const submit = () => {
    setTried(true)
    if (!included.length || hasProblem) {
      if (hasProblem) toast.error("赤い所を直してください")
      return
    }
    const groups = included.map((r) =>
      addReceive({
        pid: r.pid,
        n: parseQty(r.qtyText)!,
        exp: product(r.pid)?.track ? r.expText : null,
        orderId: r.orderId,
      })
    )
    // 手で選んだ番号を覚える（次の伝票から自動で見つける）。「登録しない」にした行も、番号と物品の組は正しいので覚える
    const learn = Object.fromEntries(
      review.rows
        .filter((r) => r.how === "manual" && r.code)
        .map((r) => [r.code, r.pid])
    )
    if (Object.keys(learn).length)
      edit((s) => ({ ...s, noteCodes: { ...s.noteCodes, ...learn } }))
    const n = included.length
    startOver()
    toast(`${n}品の入荷を登録しました`, {
      duration: 7000,
      action: {
        label: "取り消す",
        onClick: () => {
          groups.forEach((g) => cancel(g))
          toast("取り消しました")
        },
      },
    })
  }

  return (
    <div className="flex flex-col gap-(--page-gap)">
      {fileInputs}

      <Card>
        <CardHeader>
          <CardTitle>読み取った結果</CardTitle>
          <CardDescription>
            伝票と見比べて、物品・届いた数・使用期限を確かめてください。違っていたら直してから登録します。
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor="note-wh">伝票の卸業者</FieldLabel>
            <Select
              value={review.wid ?? NONE}
              onValueChange={(v) => setWid(v === NONE ? null : v)}
            >
              <SelectTrigger id="note-wh" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>分からない</SelectItem>
                {state.wholesalers.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>
              発注と結びつけるときに、この卸業者の発注を先に選びます。
            </FieldDescription>
          </Field>
          {photo ? (
            <details className="type-body">
              <summary className="cursor-pointer">撮った写真を見る</summary>
              {/* eslint-disable-next-line @next/next/no-img-element -- 撮ったばかりの写真（blob）をそのまま見せる */}
              <img
                src={photo}
                alt="撮った伝票"
                className="mt-2 w-full rounded-lg border object-contain"
              />
            </details>
          ) : null}
        </CardContent>
      </Card>

      {review.rows.length === 0 ? (
        <Alert>
          <CautionIcon />
          <AlertTitle>物品を見つけられませんでした</AlertTitle>
          <AlertDescription>
            撮り直すか、下の「読めなかった物品を選んで足す」で選んでください。横向き・真上から、伝票を画面いっぱいに撮ると読みやすくなります。
          </AlertDescription>
        </Alert>
      ) : null}

      {review.rows.map((r, i) => {
        const p = product(r.pid)
        if (!p) return null
        const bad = tried ? problems[i] : { qty: false, exp: false }
        return (
          <Card key={r.key}>
            <CardContent className="flex flex-col gap-3">
              {/* 「登録しない」の物は、品名と写真だけ薄くする（「登録する」のボタンは見えるように） */}
              <div
                className={
                  r.skip
                    ? "flex items-start gap-3 opacity-50"
                    : "flex items-start gap-3"
                }
              >
                <ProductThumb product={productTile(p)} variant="row" />
                <div className="min-w-0 flex-1">
                  <p className="type-body font-medium break-words">{p.name}</p>
                  <p className="type-caption break-words">{p.spec}</p>
                  {r.code ? (
                    <p className="type-caption">
                      {r.how === "jan"
                        ? "JAN"
                        : r.how === "model"
                          ? "型番"
                          : "番号"}{" "}
                      <span className="type-num">{r.code}</span>
                      {r.how === "manual" ? "（選んだ物品を覚えます）" : null}
                    </p>
                  ) : null}
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${p.name}を外す`}
                  onClick={() =>
                    setReview({
                      ...review,
                      rows: review.rows.filter((x) => x.key !== r.key),
                    })
                  }
                >
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                </Button>
              </div>

              {/* 二重登録の注意：最近この物品の入荷を登録している。発注が残っていなければ「登録しない」で始まる */}
              {r.recent.length ? (
                <div className="flex flex-col gap-2 rounded-lg bg-status-warn-soft px-3 py-2 text-status-warn">
                  <div className="flex gap-2 type-body">
                    <CautionIcon />
                    <div className="flex min-w-0 flex-col gap-1">
                      {r.recent.map((x) => (
                        <p key={x.at}>{recentText(state, x, p.unit)}</p>
                      ))}
                      <p className="type-caption text-status-warn">
                        {r.skip
                          ? `二重に登録しないよう「登録しない」にしています。本当にもう一度届いたときだけ「登録する」を押してください。`
                          : r.orderId
                            ? `まだ届いていない発注が残っているので、登録する方にしています。同じ物を二重に登録していないか確かめてください。`
                            : `「登録する」にしました。本当にもう一度届いた物か、伝票と見比べて確かめてください。`}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={r.skip ? "outline" : "ghost"}
                    size="sm"
                    className="self-start"
                    aria-pressed={!r.skip}
                    onClick={() => setRow(r.key, { skip: !r.skip })}
                  >
                    {r.skip ? "登録する（もう一度届いた）" : "登録しない"}
                  </Button>
                </div>
              ) : null}

              {r.skip ? (
                <p className="type-caption">この物品は登録しません。</p>
              ) : (
                <>
                  {r.candidates.length > 1 ? (
                    <Field>
                      <FieldLabel htmlFor={`note-pick-${r.key}`}>
                        同じ番号の物品が{r.candidates.length}
                        つあります。どれですか
                      </FieldLabel>
                      <Select
                        value={r.pid}
                        onValueChange={(v) => choosePid(r, v)}
                      >
                        <SelectTrigger
                          id={`note-pick-${r.key}`}
                          className="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {r.candidates.map((id) => {
                            const c = product(id)
                            return (
                              <SelectItem key={id} value={id}>
                                {c ? `${c.name}（${c.spec}）` : id}
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      </Select>
                    </Field>
                  ) : null}

                  <p className="type-caption">
                    {r.orderId ? (
                      <Badge variant="secondary" className="mr-1">
                        発注あり
                      </Badge>
                    ) : null}
                    {orderText(state, r.orderId, p.unit)}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field data-invalid={bad.qty || undefined}>
                      <FieldLabel htmlFor={`note-qty-${r.key}`}>
                        届いた数（{p.unit}）
                      </FieldLabel>
                      <QtyStepper
                        id={`note-qty-${r.key}`}
                        value={r.qtyText}
                        onChange={(v) => setRow(r.key, { qtyText: v })}
                      />
                      {bad.qty ? (
                        <FieldError>
                          <CautionIcon />
                          1以上で入れてください
                        </FieldError>
                      ) : (
                        <FieldDescription>
                          伝票の数量と同じか確かめてください
                        </FieldDescription>
                      )}
                    </Field>
                    {p.track ? (
                      <Field data-invalid={bad.exp || undefined}>
                        <FieldLabel htmlFor={`note-exp-${r.key}`}>
                          使用期限
                        </FieldLabel>
                        <Input
                          id={`note-exp-${r.key}`}
                          type="date"
                          value={r.expText}
                          onChange={(e) =>
                            setRow(r.key, { expText: e.target.value })
                          }
                          aria-invalid={bad.exp || undefined}
                          className="h-8 type-num"
                        />
                        {bad.exp ? (
                          <FieldError>
                            <CautionIcon />
                            使用期限を入れてください
                          </FieldError>
                        ) : (
                          <FieldDescription>
                            {r.exp
                              ? "伝票から読んだ日付です（月までのときは月末）"
                              : "読めなかったので、伝票か箱を見て入れてください"}
                          </FieldDescription>
                        )}
                      </Field>
                    ) : null}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )
      })}

      {review.unknown.length ? (
        <Card>
          <CardHeader>
            <CardTitle>物品が分からない番号</CardTitle>
            <CardDescription>
              伝票から読めたが、アプリの物品と結びつかない番号です。届いた物なら「物品を選ぶ」で選んでください。次からはこの番号で自動で見つけます。
              読み違い（伝票番号など）なら、そのままで構いません。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {review.unknown.map((u) => (
              <div
                key={u.code}
                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
              >
                <span className="min-w-0 type-body">
                  {u.kind === "jan" ? "JAN " : "番号 "}
                  <span className="type-num">{u.code}</span>
                  {u.exp ? (
                    <span className="ml-2 type-caption">
                      期限 {u.exp.slice(0, 7).replace("-", "/")}
                    </span>
                  ) : null}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPicking(u)}
                >
                  物品を選ぶ
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {picking !== undefined ? (
        <PickProduct
          title={
            picking ? `番号 ${picking.code} の物品を選ぶ` : "届いた物品を選ぶ"
          }
          exclude={review.rows.map((r) => r.pid)}
          onPick={pickProduct}
          onClose={() => setPicking(undefined)}
        />
      ) : (
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          onClick={() => setPicking(null)}
        >
          <HugeiconsIcon
            icon={PlusSignIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          読めなかった物品を選んで足す
        </Button>
      )}

      <div className="flex flex-col gap-2">
        <Button
          variant="default"
          size="lg"
          className="h-12 w-full touch:h-16"
          onClick={submit}
          disabled={!included.length}
        >
          <HugeiconsIcon
            icon={PackageReceiveIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          {included.length
            ? `${included.length}品の入荷を登録する`
            : "登録する物品がありません"}
        </Button>
        {review.rows.length > included.length ? (
          <p className="text-center type-caption">
            「登録しない」にした{review.rows.length - included.length}
            品は登録しません
          </p>
        ) : null}
        <Button
          variant="ghost"
          size="lg"
          className="w-full"
          onClick={startOver}
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          撮り直す（登録しない）
        </Button>
      </div>
    </div>
  )
}

/** 物品を選ぶ欄（品名で絞り込み）。この画面の中に開く */
function PickProduct({
  title,
  exclude,
  onPick,
  onClose,
}: {
  title: string
  exclude: string[]
  onPick: (pid: string) => void
  onClose: () => void
}) {
  const { state } = useStore()
  const [query, setQuery] = React.useState("")
  const rows = React.useMemo(
    () =>
      buildPickProducts(state, query).filter(
        (r) => !exclude.includes(r.product.id)
      ),
    [state, query, exclude]
  )
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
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
        </InputGroup>
        <div className="flex max-h-96 flex-col overflow-y-auto rounded-lg border">
          {rows.length ? (
            rows.map((r) => (
              <button
                key={r.product.id}
                type="button"
                className="flex items-center gap-3 border-b px-3 py-2 text-left last:border-b-0 hover:bg-muted"
                onClick={() => onPick(r.product.id)}
              >
                <ProductThumb product={r.product} variant="row" />
                <span className="min-w-0">
                  <span className="block type-body break-words">
                    {r.product.name}
                  </span>
                  <span className="block type-caption break-words">
                    {r.spec}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <p className="p-3 type-body text-muted-foreground">
              見つかりません
            </p>
          )}
        </div>
        <Button variant="ghost" onClick={onClose}>
          閉じる
        </Button>
      </CardContent>
    </Card>
  )
}
