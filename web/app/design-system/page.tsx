"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Alert02Icon,
  Calendar03Icon,
  DeliveryTruck01Icon,
  PackageMinusIcon,
  Moon02Icon,
  PackageOpenIcon,
  PlusSignIcon,
  QrCodeScanIcon,
  Search01Icon,
  ShoppingCart01Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "sonner"

import { ColorPair } from "./_components/color-pair"
import { StateMatrix, previewState } from "./_components/state-matrix"

/* ---------- 見本データ（index.html の物品マスタより） ---------- */
const PRODUCTS = [
  { id: "P-001", name: "トップシリンジ20mｌ", spec: "20mL (SB) 50本", maker: "AFM(トップ)", img: "/img/P-001.jpg", qty: 2, par: 5, unit: "箱", status: "low" as const },
  { id: "P-002", name: "シリンジ2.5ml針なし", spec: "2.5mL 針ナシ 100本", maker: "AFM(トップ)", img: "/img/P-002.jpg", qty: 1, par: 3, unit: "箱", status: "req" as const },
  { id: "P-005", name: "アルショットヘキシジン0.1", spec: "2折 60包", maker: "アルフレッサメディカル", img: "/img/P-005.jpg", qty: 8, par: 4, unit: "箱", status: "ok" as const },
]
const STATUS_TEXT = { low: "少ない", ok: "足りている", req: "発注中", warn: "期限が近い" } as const

const SECTIONS = [
  ["foundations", "基礎"],
  ["actions", "ボタン"],
  ["inputs", "入力"],
  ["display", "表示"],
  ["feedback", "知らせ"],
  ["overlays", "重なる画面"],
  ["rules", "Do / Don't"],
  ["screen", "画面の例"],
] as const

/* ---------- 小さな部品 ---------- */
function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-20 flex-col gap-6 border-t py-10">
      <div className="flex flex-col gap-1">
        <h2 className="type-title">{title}</h2>
        {lead && <p className="type-body text-muted-foreground">{lead}</p>}
      </div>
      {children}
    </section>
  )
}

function Block({ title, when, children }: { title: string; when?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col">
        <h3 className="type-section">{title}</h3>
        {when && <p className="type-caption">{when}</p>}
      </div>
      {children}
    </div>
  )
}

function Example({ title, tone, children }: { title: string; tone?: "do" | "dont"; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className={tone === "dont" ? "type-label text-destructive" : "type-label"}>{title}</span>
      <div className="flex flex-wrap items-center gap-2 rounded-lg border p-4">{children}</div>
    </div>
  )
}

function Icon({ icon, ...props }: { icon: typeof Search01Icon } & Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon">) {
  return <HugeiconsIcon icon={icon} strokeWidth={2} {...props} />
}

// サーバーはテーマを知らないので、テーマで分岐して描くとハイドレーションがずれる。
// 両方のアイコンを描いて CSS（.dark）で出し分け、テーマはクリックの時点で読む
function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="ライト・ダークを切り替える"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Icon icon={Moon02Icon} className="dark:hidden" />
      <Icon icon={Sun03Icon} className="hidden dark:block" />
    </Button>
  )
}

/* ---------- ページ ---------- */
export default function DesignSystemPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col px-4 pb-24">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b bg-background/95 py-3 backdrop-blur">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-section">在庫管理 デザインシステム</span>
          <span className="type-caption">shadcn Mira（bkqrQnrua）＋ 規則は web/DESIGN.md</span>
        </div>
        {/* スマホでは目次が3段に折れて画面を覆うので、md 以上だけ出す */}
        <nav aria-label="セクション" className="hidden flex-wrap gap-1 md:flex">
          {SECTIONS.map(([id, label]) => (
            <Button key={id} variant="ghost" size="sm" asChild>
              <a href={`#${id}`}>{label}</a>
            </Button>
          ))}
        </nav>
        <ThemeToggle />
      </header>

      {/* ---------- 概要 ---------- */}
      <section className="flex flex-col gap-3 py-10">
        <h1 className="type-title">さいとう内科クリニックの在庫管理</h1>
        <p className="type-body max-w-2xl text-muted-foreground">
          PC では Mira の密な見た目のまま。スマホ・タブレットでは、押せる物を 44px 以上・入力欄の文字を 16px にそろえます。
          この画面をスマホで開くと、同じボタンが大きくなるのを確かめられます。
        </p>
      </section>

      {/* ---------- 基礎 ---------- */}
      <Section id="foundations" title="基礎" lead="色は役割の組み合わせで見せ、文字と背景のコントラストをその場で測っています（4.5 以上が本文の基準）。">
        <Block title="色の役割">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <ColorPair name="ページ" background="background" foreground="foreground" />
            <ColorPair name="カード" background="card" foreground="card-foreground" />
            <ColorPair name="重なる画面" background="popover" foreground="popover-foreground" />
            <ColorPair name="主な操作" background="primary" foreground="primary-foreground" />
            <ColorPair name="二番目の操作" background="secondary" foreground="secondary-foreground" />
            <ColorPair name="補足（調整済み）" background="muted" foreground="muted-foreground" />
            <ColorPair name="ホバー" background="accent" foreground="accent-foreground" />
            <ColorPair name="エラー" background="background" foreground="destructive" />
          </div>
        </Block>
        <Block title="在庫の状態（追加した色）" when="文字色とうすい背景の組。色だけでなく、必ず文言と一緒に使う。">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <ColorPair name="少ない" background="status-low-soft" foreground="status-low" />
            <ColorPair name="足りている" background="status-ok-soft" foreground="status-ok" />
            <ColorPair name="発注中・入荷" background="status-req-soft" foreground="status-req" />
            <ColorPair name="期限が近い・使った" background="status-warn-soft" foreground="status-warn" />
          </div>
        </Block>
        <Block title="卸業者の色（追加した色）" when="卸業者の名前（と建物のアイコン）・発注済みカードの外枠だけに使う。緑は使わない。どの画面でも同じ社は同じ色。">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <ColorPair name="1 青" background="card" foreground="tone-1" />
            <ColorPair name="2 紫" background="card" foreground="tone-2" />
            <ColorPair name="3 橙" background="card" foreground="tone-3" />
            <ColorPair name="4 桃" background="card" foreground="tone-4" />
            <ColorPair name="5 青緑" background="card" foreground="tone-5" />
          </div>
        </Block>
        <Block title="文字の段" when="書体は Noto Sans JP 1つ。和文は詰まって見えるので行間は 1.6 以上。">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>クラス</TableHead>
                <TableHead>大きさ / 太さ / 行間</TableHead>
                <TableHead>使う所</TableHead>
                <TableHead>見本</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                ["type-title", "20 / 700 / 1.4", "画面の見出し", <span key="a" className="type-title">今日の在庫</span>],
                ["type-section", "15 / 700 / 1.5", "まとまりの見出し", <span key="b" className="type-section">定数を下回った物</span>],
                ["type-body", "14 / 400 / 1.7", "本文・説明", <span key="c" className="type-body">棚の数と合っていないかもしれません。</span>],
                ["type-label", "12 / 500 / 1.6", "表の見出し・小さなラベル", <span key="d" className="type-label">発注先</span>],
                ["type-caption", "12 / 400 / 1.6", "規格・メーカー・日付", <span key="e" className="type-caption">20mL (SB) 50本・AFM(トップ)</span>],
                ["type-figure", "28 / 700 / 1.1", "在庫数・まとめの数字", <span key="f" className="type-figure">128</span>],
              ].map(([token, spec, use, sample]) => (
                <TableRow key={token as string}>
                  <TableCell className="font-mono">{token}</TableCell>
                  <TableCell className="type-num">{spec}</TableCell>
                  <TableCell>{use}</TableCell>
                  <TableCell className="max-w-64 truncate">{sample}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="type-body max-w-2xl">
            本文の見本：期限の近い在庫から順に減らします。使用期限は箱に書いてある日付を入れてください。
            物品ID（<code className="font-mono">P-001</code>）や JAN コード（<code className="font-mono type-num">4996404010041</code>）は等幅で表示します。
          </p>
        </Block>
        <Block title="角の丸み" when="Mira のまま（--radius 0.625rem の倍数）。">
          <div className="flex flex-wrap gap-4">
            {[
              ["rounded-sm", "小さな印"],
              ["rounded-md", "ボタン・入力欄"],
              ["rounded-lg", "タブ・注意書き"],
              ["rounded-xl", "カード・ダイアログ"],
              ["rounded-full", "バッジ"],
            ].map(([cls, use]) => (
              <div key={cls} className="flex flex-col items-center gap-2">
                <div className={`size-16 border-2 border-primary bg-muted ${cls}`} />
                <span className="font-mono text-xs">{cls}</span>
                <span className="type-caption">{use}</span>
              </div>
            ))}
          </div>
        </Block>
      </Section>

      {/* ---------- ボタン ---------- */}
      <Section id="actions" title="ボタン">
        <Block title="ふつうの使い方" when="一つのまとまりに主な操作（primary）は一つだけ。">
          <div className="flex flex-wrap gap-2">
            <Button>発注する</Button>
            <Button variant="outline">やめる</Button>
          </div>
        </Block>
        <Block title="状態の一覧" when="ホバー・フォーカス・押下・無効を並べて固定表示。">
          <StateMatrix
            rows={["default", "outline", "secondary", "ghost", "destructive", "link"] as const}
            states={["default", "hover", "focus", "active", "disabled", "loading"]}
            render={(variant, state) =>
              state === "loading" ? (
                <Button variant={variant} disabled>
                  <Spinner data-icon="inline-start" />
                  登録中
                </Button>
              ) : (
                <Button variant={variant} {...previewState(state)}>
                  発注する
                </Button>
              )
            }
          />
        </Block>
        <Block title="「使った」と「入荷」（追加した種類）" when="取り違えると在庫が逆に動く。琥珀色＝減る、青＝増える。">
          <StateMatrix
            rows={["use", "receive"] as const}
            states={["default", "hover", "focus", "disabled"]}
            render={(variant, state) => (
              <Button variant={variant} {...previewState(state)}>
                <Icon icon={variant === "use" ? PackageMinusIcon : PlusSignIcon} data-icon="inline-start" />
                {variant === "use" ? "使った" : "入荷"}
              </Button>
            )}
          />
        </Block>
        <Block title="「発注」（追加した種類）" when="塗りの青。行の日付の下に置く（「納品登録」の緑と同じ位置・大きさ）。発注済みの物は同じ場所に「発注中」バッジ。">
          <StateMatrix
            rows={["order"] as const}
            states={["default", "hover", "focus", "disabled"]}
            render={(variant, state) => (
              <Button variant={variant} size="lg" {...previewState(state)}>
                <Icon icon={ShoppingCart01Icon} data-icon="inline-start" />
                発注
              </Button>
            )}
          />
        </Block>
        <Block title="大きさ" when="PC での大きさ。スマホ・タブレットでは、どれも 44px 以上になる。">
          <div className="flex flex-wrap items-center gap-2">
            {(["xs", "sm", "default", "lg"] as const).map((size) => (
              <Button key={size} size={size} variant="outline">
                {size}
              </Button>
            ))}
            {(["icon-xs", "icon-sm", "icon", "icon-lg"] as const).map((size) => (
              <Button key={size} size={size} variant="outline" aria-label="QRを読む">
                <Icon icon={QrCodeScanIcon} />
              </Button>
            ))}
          </div>
        </Block>
        <Block title="バッジ（在庫の状態）">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="low">少ない</Badge>
            <Badge variant="ok">足りている</Badge>
            <Badge variant="req">発注中</Badge>
            <Badge variant="warn">期限が近い</Badge>
            <Badge variant="secondary">目安なし</Badge>
            <Badge variant="outline">取り消し</Badge>
          </div>
        </Block>
        <Block title="選ぶ（ToggleGroup）" when="2〜5個から一つ。ボタンを並べて自前で選択状態を作らない。">
          <ToggleGroup type="single" defaultValue="low" variant="outline">
            <ToggleGroupItem value="low">少ない物</ToggleGroupItem>
            <ToggleGroupItem value="req">発注中</ToggleGroupItem>
            <ToggleGroupItem value="all">すべて</ToggleGroupItem>
          </ToggleGroup>
        </Block>
      </Section>

      {/* ---------- 入力 ---------- */}
      <Section id="inputs" title="入力" lead="フォームは FieldGroup と Field で組む。エラーは Field に data-invalid、入力欄に aria-invalid。">
        <div className="grid gap-8 md:grid-cols-2">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ds-qty">使った数</FieldLabel>
              <Input id="ds-qty" type="number" inputMode="numeric" defaultValue={1} min={1} className="type-num" />
              <FieldDescription>1回に使った箱の数。</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="ds-exp">使用期限</FieldLabel>
              <Input id="ds-exp" type="date" />
            </Field>
            <Field data-invalid>
              <FieldLabel htmlFor="ds-recv">届いた数</FieldLabel>
              <Input id="ds-recv" type="number" inputMode="numeric" defaultValue={0} aria-invalid />
              <FieldError>届いた数を1以上で入れてください</FieldError>
            </Field>
            <Field data-disabled>
              <FieldLabel htmlFor="ds-dis">物品ID</FieldLabel>
              <Input id="ds-dis" defaultValue="P-001" disabled className="font-mono" />
            </Field>
          </FieldGroup>
          <FieldGroup>
            <Field>
              <FieldLabel>発注先</FieldLabel>
              <Select defaultValue="w1">
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="選んでください" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="w1">アルフレッサ</SelectItem>
                    <SelectItem value="w2">富士フイルムメディカル</SelectItem>
                    <SelectItem value="w3">スズケン</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="ds-search">さがす</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <Icon icon={Search01Icon} />
                </InputGroupAddon>
                <InputGroupInput id="ds-search" placeholder="品名・メーカー・JANで探す" />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton aria-label="QRで探す">
                    <Icon icon={QrCodeScanIcon} />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>
            <Field>
              <FieldLabel htmlFor="ds-note">メモ</FieldLabel>
              <Textarea id="ds-note" placeholder="卸への連絡事項など" />
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="ds-fav" defaultChecked />
              <FieldLabel htmlFor="ds-fav">お気に入りに入れる</FieldLabel>
            </Field>
          </FieldGroup>
        </div>
      </Section>

      {/* ---------- 表示 ---------- */}
      <Section id="display" title="表示">
        <Block title="物品の一覧（Item）" when="写真・品名・規格・在庫数・状態。長い品名は2行まで折り返す。">
          <ItemGroup className="rounded-xl border">
            {[...PRODUCTS, { ...PRODUCTS[0], id: "P-LONG", name: "エクステンションチューブ　トップ X2-100 50入（とても長い品名の例）", img: "", status: "warn" as const, qty: 4 }].map((p, i) => (
              <React.Fragment key={p.id}>
                {i > 0 && <ItemSeparator />}
                <Item>
                  <ItemMedia className="size-12 overflow-hidden rounded-md bg-muted">
                    {p.img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.img} alt="" className="size-full object-cover" />
                    ) : (
                      <Icon icon={PackageOpenIcon} className="text-muted-foreground" />
                    )}
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="line-clamp-2">{p.name}</ItemTitle>
                    <ItemDescription>
                      {p.spec}・{p.maker}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="flex-col items-end gap-1">
                    <span>
                      <span className="type-figure text-xl">{p.qty}</span>
                      <span className="type-caption ml-0.5">{p.unit}</span>
                    </span>
                    <Badge variant={p.status}>{STATUS_TEXT[p.status]}</Badge>
                  </ItemActions>
                </Item>
              </React.Fragment>
            ))}
          </ItemGroup>
        </Block>
        <Block title="読み込み中（Skeleton）">
          <div className="flex items-center gap-3 rounded-xl border p-3">
            <Skeleton className="size-12 rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        </Block>
        <Block title="まとめの数字（Card）">
          <div className="grid grid-cols-3 gap-3">
            {[
              ["定数を下回った物", "21", "品", "text-status-low"],
              ["発注済み（未納品）", "6", "件", "text-status-req"],
              ["期限が30日以内", "0", "件", "text-status-warn"],
            ].map(([label, n, u, color]) => (
              <Card key={label}>
                <CardHeader>
                  <CardDescription>{label}</CardDescription>
                  <CardTitle>
                    <span className={`type-figure ${color}`}>{n}</span>
                    <span className="type-caption ml-1">{u}</span>
                  </CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>
        </Block>
      </Section>

      {/* ---------- 知らせ ---------- */}
      <Section id="feedback" title="知らせ" lead="画面に残す注意は Alert、操作の結果はトースト。登録・発注・入荷のトーストには必ず「取り消す」を付ける。">
        <div className="grid gap-4 md:grid-cols-2">
          <Alert>
            <Icon icon={Alert02Icon} />
            <AlertTitle>アプリの在庫は 0箱 です</AlertTitle>
            <AlertDescription>棚の数と合っていないかもしれません。登録はできるので、あとで棚卸しで数を直してください。</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <Icon icon={Alert02Icon} />
            <AlertTitle>保存できませんでした</AlertTitle>
            <AlertDescription>通信が切れています。電波の届く所で、もう一度押してください。</AlertDescription>
          </Alert>
        </div>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Icon icon={DeliveryTruck01Icon} />
            </EmptyMedia>
            <EmptyTitle>発注済みの物はありません</EmptyTitle>
            <EmptyDescription>発注すると、届くまでここに出ます。</EmptyDescription>
          </EmptyHeader>
        </Empty>
        {/* トーストは押して出す。表示時間：ふつう 3秒（Toaster の既定）／取り消し付き 7秒（元のアプリと同じ） */}
        <div className="flex flex-col gap-2">
          <p className="type-label">トースト（押すと画面の下に出ます）</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => toast("サージカルマスク を保存しました")}>
              ふつう
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast("サージカルマスク 2箱 使用を登録しました", {
                  duration: 7000,
                  action: { label: "取り消す", onClick: () => toast("取り消しました") },
                })
              }
            >
              取り消し付き
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast.error("保存できませんでした", {
                  description: "通信が切れています。電波の届く所で、もう一度押してください。",
                })
              }
            >
              失敗
            </Button>
          </div>
        </div>
      </Section>

      {/* ---------- 重なる画面 ---------- */}
      <Section id="overlays" title="重なる画面" lead="作業は下から出る Sheet、取り消しなど後戻りしにくい操作の確認は AlertDialog。">
        <div className="flex flex-wrap gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="use">
                <Icon icon={PackageMinusIcon} data-icon="inline-start" />
                使った（Sheet を開く）
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="mx-auto max-w-xl rounded-t-xl">
              <SheetHeader>
                <SheetTitle>使ったを登録</SheetTitle>
                <SheetDescription>トップシリンジ20mｌ・いまの在庫 2箱</SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <Field>
                  <FieldLabel htmlFor="ds-sheet-qty">使った数</FieldLabel>
                  <Input id="ds-sheet-qty" type="number" inputMode="numeric" defaultValue={1} className="type-num" />
                </Field>
              </div>
              <SheetFooter>
                <Button variant="use">使ったを登録する</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">発注を取り消す（AlertDialog を開く）</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>発注を取り消しますか</AlertDialogTitle>
                <AlertDialogDescription>シリンジ2.5ml針なし 3箱（発注済み）を取り消します。記録は履歴に残ります。</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>やめる</AlertDialogCancel>
                <AlertDialogAction variant="destructive">取り消す</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </Section>

      {/* ---------- Do / Don't ---------- */}
      <Section id="rules" title="Do / Don't">
        <div className="grid gap-6 md:grid-cols-2">
          <Example title="Do：主な操作は一つ">
            <Button>発注する</Button>
            <Button variant="outline">やめる</Button>
          </Example>
          <Example title="Don't：主な操作が二つ" tone="dont">
            <Button>発注する</Button>
            <Button>やめる</Button>
          </Example>
          <Example title="Do：「使った」と「入荷」は色で分ける">
            <Button variant="use">使った</Button>
            <Button variant="receive">入荷</Button>
          </Example>
          <Example title="Don't：同じ色にする" tone="dont">
            <Button>使った</Button>
            <Button>入荷</Button>
          </Example>
          <Example title="Do：状態は文言つきのバッジ">
            <Badge variant="low">少ない</Badge>
            <Badge variant="ok">足りている</Badge>
          </Example>
          <Example title="Don't：色の点だけ" tone="dont">
            <span aria-hidden className="size-2.5 rounded-full bg-status-low" />
            <span aria-hidden className="size-2.5 rounded-full bg-status-ok" />
          </Example>
        </div>
      </Section>

      {/* ---------- 画面の例 ---------- */}
      <Section id="screen" title="画面の例：ホーム" lead="トークンと部品だけで組んだホーム。スマホ幅（375px）で見る想定。">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-2xl border p-4">
          <div className="flex items-baseline justify-between">
            <h3 className="type-title">今日の在庫</h3>
            <span className="type-caption flex items-center gap-1">
              <Icon icon={Calendar03Icon} className="size-3.5" />
              12月5日（土）
            </span>
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Icon icon={Search01Icon} />
            </InputGroupAddon>
            <InputGroupInput placeholder="品名・メーカー・JANで探す" aria-label="物品を探す" />
          </InputGroup>
          <Tabs defaultValue="low">
            <TabsList className="w-full">
              <TabsTrigger value="low">少ない 21</TabsTrigger>
              <TabsTrigger value="req">発注中 6</TabsTrigger>
              <TabsTrigger value="exp">期限 0</TabsTrigger>
            </TabsList>
            <TabsContent value="low">
              <ItemGroup>
                {PRODUCTS.slice(0, 2).map((p) => (
                  <Item key={p.id} variant="outline">
                    <ItemMedia className="size-12 overflow-hidden rounded-md bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.img} alt="" className="size-full object-cover" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>{p.name}</ItemTitle>
                      <ItemDescription className="type-num">
                        {p.qty}
                        {p.unit}（定数 {p.par}）
                      </ItemDescription>
                    </ItemContent>
                    <Badge variant={p.status}>{STATUS_TEXT[p.status]}</Badge>
                  </Item>
                ))}
              </ItemGroup>
            </TabsContent>
            <TabsContent value="req">
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>見本では省略</EmptyTitle>
                </EmptyHeader>
              </Empty>
            </TabsContent>
            <TabsContent value="exp">
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>期限が近い物はありません</EmptyTitle>
                </EmptyHeader>
              </Empty>
            </TabsContent>
          </Tabs>
          <Separator />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="use">
              <Icon icon={PackageMinusIcon} data-icon="inline-start" />
              使った
            </Button>
            <Button variant="receive">
              <Icon icon={PlusSignIcon} data-icon="inline-start" />
              入荷
            </Button>
          </div>
          <Button size="lg">
            <Icon icon={ShoppingCart01Icon} data-icon="inline-start" />
            少ない物をまとめて発注
          </Button>
        </div>
      </Section>
    </div>
  )
}
