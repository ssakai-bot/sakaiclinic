"use client"

// 作業のシート（物品の詳細・使った・発注・納品 …）を出す場所。アプリの画面に1つだけ置き、どこからでも useSheets() で開く。
// スマホは下から、タブレット・PC は右から出す（広い画面で下から全幅に出ると、目と手の移動が長い）。
// 詳細から「使った」などを開いたとき（物品を選ぶ → 入荷の登録も）は重ねて開き、左上の「‹」で戻る。✕ は全部閉じる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useStore } from "@/lib/store/store"

import { CartSheet } from "./cart-sheet"
import { DetailSheet } from "./detail-sheet"
import { ExpirySheet } from "./expiry-sheet"
import { OrderListSheet, PlacedSheet } from "./order-list-sheet"
import { OrderSheet } from "./order-sheet"
import { PickProductSheet } from "./pick-product-sheet"
import { ProductEditSheet } from "./product-edit-sheet"
import { ReceiveSheet } from "./receive-sheet"
import { SheetsContext, type ConfirmOptions, type OpenedFrom, type ReceiveTarget, type Sheets } from "./sheets-context"
import { UseSheet } from "./use-sheet"
import { UsedByQrSheet } from "./used-by-qr-sheet"
import { UsersSheet } from "./users-sheet"

/** 積み重ねたシート1枚分。openedAt は開いた時刻（中身を作り直す key と、「あと○日」の基準に使う） */
type Entry = { openedAt: number } & (
  | { kind: "detail" | "use" | "order" | "expiry"; pid: string }
  | { kind: "users" }
  | { kind: "cart" }
  | { kind: "editProduct"; pid: string | null }
  | { kind: "receive"; target: ReceiveTarget }
  | { kind: "pick" }
  | { kind: "orderList"; wid: string }
  | { kind: "placed"; at: string }
  | { kind: "usedByQr"; pid: string; group: string }
)

/**
 * シートの題。1つの物品についてのシート（詳細・使った・発注・納品／入荷・使用期限）は、
 * 「使用の登録」などの作業名ではなく品名そのものを題にする（中身の上に品名を重ねて出さない。
 * 何の作業かは、中身の一番下の色付きのボタンで分かる）。品名が見つからないときだけ作業名
 */
function titleOf(e: Entry, productName: (pid: string) => string | undefined, orderPid: (orderId: string) => string | undefined): string {
  switch (e.kind) {
    case "detail":
      return productName(e.pid) ?? "物品の詳細"
    case "use":
      return productName(e.pid) ?? "使用の登録"
    case "order":
      return productName(e.pid) ?? "カゴに入れる"
    case "cart":
      return "発注のカゴ"
    case "receive": {
      const pid = "orderId" in e.target ? orderPid(e.target.orderId) : e.target.pid
      // 発注から届いた物は「納品」、発注によらない物（サンプルなど）は「入荷」
      return (pid && productName(pid)) ?? ("orderId" in e.target ? "納品の登録" : "入荷の登録")
    }
    case "pick":
      return "物品を選ぶ"
    case "orderList":
      return "発注リスト"
    case "placed":
      return "今回の発注文"
    case "expiry":
      return productName(e.pid) ?? "使用期限の登録"
    case "users":
      return "使う人の切り替え"
    case "editProduct":
      return (e.pid && productName(e.pid)) || "物品の追加"
    case "usedByQr":
      return productName(e.pid) ?? "使用を登録しました"
  }
}

export function SheetsProvider({ children }: { children: React.ReactNode }) {
  // 閉じるときも中身はすぐ消さない（閉じる動きの間、中身が空にならないように）。次に開くときに入れ替える
  const [open, setOpen] = React.useState(false)
  const [stack, setStack] = React.useState<Entry[]>([])
  // 確認の小さな窓。開いている間も中身を持ち、閉じる動きのあいだ文字が消えないようにする
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [confirmOptions, setConfirmOptions] = React.useState<ConfirmOptions | null>(null)

  const sheets = React.useMemo<Sheets>(() => {
    // 詳細・物品を選ぶシートから開いたときは重ねる（‹ で戻れる）。ほかの場所からなら、それだけを開く
    const push = (entry: Entry, from?: OpenedFrom) => {
      setStack((s) => (from ? [...s, entry] : [entry]))
      setOpen(true)
    }
    return {
      openDetail: (pid) => push({ kind: "detail", pid, openedAt: Date.now() }),
      openUse: (pid, from) => push({ kind: "use", pid, openedAt: Date.now() }, from),
      openCart: () => push({ kind: "cart", openedAt: Date.now() }),
      openOrder: (pid, from) => push({ kind: "order", pid, openedAt: Date.now() }, from),
      openReceive: (target, from) => push({ kind: "receive", target, openedAt: Date.now() }, from),
      openPickForReceive: () => push({ kind: "pick", openedAt: Date.now() }),
      openOrderList: (wid) => push({ kind: "orderList", wid, openedAt: Date.now() }),
      openPlaced: (at) => push({ kind: "placed", at, openedAt: Date.now() }),
      openExpiry: (pid, from) => push({ kind: "expiry", pid, openedAt: Date.now() }, from),
      openUsers: () => push({ kind: "users", openedAt: Date.now() }),
      openEditProduct: (pid, from) => push({ kind: "editProduct", pid, openedAt: Date.now() }, from),
      openUsedByQr: (pid, group) => push({ kind: "usedByQr", pid, group, openedAt: Date.now() }),
      confirm: (c) => {
        setConfirmOptions(c)
        setConfirmOpen(true)
      },
      close: () => setOpen(false),
    }
  }, [])

  const back = React.useCallback(() => setStack((s) => s.slice(0, -1)), [])
  const top = stack.at(-1)
  const { state } = useStore()
  const productName = (pid: string) => state.products.find((p) => p.id === pid)?.name
  const orderPid = (orderId: string) => state.orders.find((o) => o.id === orderId)?.pid

  return (
    <SheetsContext.Provider value={sheets}>
      {children}
      <Sheet open={open} onOpenChange={setOpen}>
        {top ? (
          <SheetFrame title={titleOf(top, productName, orderPid)} onBack={stack.length > 1 ? back : undefined}>
            <SheetBody key={top.openedAt} entry={top} />
          </SheetFrame>
        ) : null}
      </Sheet>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        {confirmOptions ? (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmOptions.title}</AlertDialogTitle>
              <AlertDialogDescription>{confirmOptions.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>やめる</AlertDialogCancel>
              <AlertDialogAction variant={confirmOptions.danger ? "destructive" : "default"} onClick={confirmOptions.onOk}>
                {confirmOptions.okLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
    </SheetsContext.Provider>
  )
}

/** シート1枚の中身 */
function SheetBody({ entry }: { entry: Entry }) {
  switch (entry.kind) {
    case "detail":
      return <DetailSheet pid={entry.pid} openedAt={entry.openedAt} />
    case "use":
      return <UseSheet pid={entry.pid} />
    case "order":
      return <OrderSheet pid={entry.pid} />
    case "cart":
      return <CartSheet />
    case "receive":
      return <ReceiveSheet target={entry.target} />
    case "pick":
      return <PickProductSheet />
    case "orderList":
      return <OrderListSheet wid={entry.wid} openedAt={entry.openedAt} />
    case "placed":
      return <PlacedSheet at={entry.at} openedAt={entry.openedAt} />
    case "expiry":
      return <ExpirySheet pid={entry.pid} openedAt={entry.openedAt} />
    case "users":
      return <UsersSheet />
    case "editProduct":
      return <ProductEditSheet pid={entry.pid} />
    case "usedByQr":
      return <UsedByQrSheet pid={entry.pid} group={entry.group} />
  }
}

/** シートの外枠：題（と戻るボタン）、その下にスクロールする中身 */
function SheetFrame({
  title,
  onBack,
  children,
}: {
  title: string
  onBack?: () => void
  children: React.ReactNode
}) {
  const isMobile = useIsMobile()
  return (
    <SheetContent
      side={isMobile ? "bottom" : "right"}
      // 説明文は置かない（題と中身で足りる）。置かないことを Radix に伝える
      aria-describedby={undefined}
      className="gap-0 data-[side=bottom]:max-h-[92svh] data-[side=bottom]:rounded-t-xl data-[side=right]:w-full data-[side=right]:sm:max-w-md"
    >
      {/* 右上の ✕（SheetContent が置く）と重ならないよう、右を空ける */}
      <SheetHeader className="min-h-14 flex-row items-center gap-1 px-4 pt-3 pr-14 pb-2">
        {onBack ? (
          <Button variant="ghost" size="icon-sm" className="-ml-1.5" aria-label="前の画面に戻る" onClick={onBack}>
            <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
          </Button>
        ) : null}
        {/* 品名が題になると長いことがあるので、2行まで出して残りは省く */}
        <SheetTitle className="type-section line-clamp-2 min-w-0">{title}</SheetTitle>
      </SheetHeader>
      {/* 下は iPhone のホームバーの分も空ける */}
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
    </SheetContent>
  )
}
