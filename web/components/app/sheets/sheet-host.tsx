"use client"

// 作業のシート（物品の詳細・使った …）を出す場所。アプリの画面に1つだけ置き、どこからでも useSheets() で開く。
// スマホは下から、タブレット・PC は右から出す（広い画面で下から全幅に出ると、目と手の移動が長い）。
// 詳細から「使った」などを開いたときは重ねて開き、左上の「‹」で詳細に戻る。✕ は全部閉じる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"

import { DetailSheet } from "./detail-sheet"
import { OrderSheet } from "./order-sheet"
import { SheetsContext, type Sheets } from "./sheets-context"
import { UseSheet } from "./use-sheet"

type Entry = { kind: "detail" | "use" | "order"; pid: string; openedAt: number }

const TITLE: Record<Entry["kind"], string> = {
  detail: "物品の詳細",
  use: "使用の登録",
  order: "発注",
}

export function SheetsProvider({ children }: { children: React.ReactNode }) {
  // 閉じるときも中身はすぐ消さない（閉じる動きの間、中身が空にならないように）。次に開くときに入れ替える
  const [open, setOpen] = React.useState(false)
  const [stack, setStack] = React.useState<Entry[]>([])

  const sheets = React.useMemo<Sheets>(() => {
    // 詳細から開いたときは重ねる（‹ で詳細に戻れる）。ほかの場所からなら、それだけを開く
    const push = (entry: Entry, from?: "detail") => {
      setStack((s) => (from === "detail" ? [...s, entry] : [entry]))
      setOpen(true)
    }
    return {
      openDetail: (pid) => {
        setStack([{ kind: "detail", pid, openedAt: Date.now() }])
        setOpen(true)
      },
      openUse: (pid, from) => push({ kind: "use", pid, openedAt: Date.now() }, from),
      openOrder: (pid, from) => push({ kind: "order", pid, openedAt: Date.now() }, from),
      close: () => setOpen(false),
    }
  }, [])

  const back = React.useCallback(() => setStack((s) => s.slice(0, -1)), [])
  const top = stack.at(-1)

  return (
    <SheetsContext.Provider value={sheets}>
      {children}
      <Sheet open={open} onOpenChange={setOpen}>
        {top ? (
          <SheetFrame title={TITLE[top.kind]} onBack={stack.length > 1 ? back : undefined}>
            {top.kind === "detail" ? (
              <DetailSheet key={top.openedAt} pid={top.pid} openedAt={top.openedAt} />
            ) : top.kind === "use" ? (
              <UseSheet key={top.openedAt} pid={top.pid} />
            ) : (
              <OrderSheet key={top.openedAt} pid={top.pid} />
            )}
          </SheetFrame>
        ) : null}
      </Sheet>
    </SheetsContext.Provider>
  )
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
        <SheetTitle className="type-section">{title}</SheetTitle>
      </SheetHeader>
      {/* 下は iPhone のホームバーの分も空ける */}
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
    </SheetContent>
  )
}
