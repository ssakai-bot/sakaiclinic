"use client"

// 発注のカゴ。現場看護師・在庫担当・管理者が入れた「必要な物」を、卸業者ごとに並べる。
// 在庫担当・管理者と代理の現場看護師は、午前・午後の発注の時間に「発注する」でまとめて発注にできる（発注にするとカゴは空になる）。
// ほかの現場看護師は見るだけ（自分が入れた物は外せる）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Alert02Icon,
  Building03Icon,
  Cancel01Icon,
  MinusSignIcon,
  PlusSignIcon,
  ShoppingCart01Icon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { useStore } from "@/lib/store/store"
import { buildCartView, orderSlot } from "@/lib/view/cart"

import { ProductThumb } from "../product-thumb"
import { TONE } from "../wholesaler-tone"
import { useSheets } from "./sheets-context"

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })

export function CartSheet() {
  const { state, me, editCart, removeFromCart, placeCart } = useStore()
  const { confirm, openPlaced } = useSheets()
  const view = React.useMemo(() => buildCartView(state, me), [state, me])
  // シートを開いた時点の時刻で「午前・午後」を決める
  const [slot] = React.useState(() => orderSlot(new Date()))

  const place = () => {
    const pids = view.groups.flatMap((g) => g.rows.map((r) => r.pid))
    confirm({
      title: `${slot}の発注をしますか？`,
      description: `${view.wholesalerCount}社・${view.count}品を発注にします。カゴは空になります。卸業者にはまだ届きません。次の画面の発注文をコピーして送ってください。`,
      okLabel: "発注する",
      onOk: () => {
        // 続けて、この回の分だけの発注文を出す
        openPlaced(placeCart(pids))
        toast(`${slot}の発注をしました（${view.count}品）`)
      },
    })
  }

  if (!view.count) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} />
          </EmptyMedia>
          <EmptyTitle>カゴは空です</EmptyTitle>
          <EmptyDescription>物品の「カゴに入れる」で、必要な物をここに貯めます。</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="type-body">
        {view.canPlace
          ? `必要な物がたまっています。${slot}の発注の時間に、ここからまとめて発注します。`
          : "必要な物をここにためておくと、午前・午後の発注の時間に、在庫担当か管理者（不在のときは代理の人）がまとめて発注します。"}
      </p>

      {view.groups.map((g) => {
        const tone = TONE[g.tone]
        return (
          <section key={g.wholesalerId} className={cn("rounded-xl p-3 ring-2", tone.ring)}>
            <h3 className="flex items-baseline gap-2 text-base">
              <span className={cn("flex items-center gap-1.5 font-bold", tone.text)}>
                <HugeiconsIcon icon={Building03Icon} strokeWidth={2} aria-hidden="true" className="size-4.5" />
                {g.name}
              </span>
              <span className="text-sm text-muted-foreground">
                <span className="type-num">{g.rows.length}</span>品
              </span>
              {view.showPrice && g.total != null ? (
                <span className="type-num ml-auto text-sm text-muted-foreground">{yen.format(g.total)}</span>
              ) : null}
            </h3>
            <ul className="mt-2 flex flex-col divide-y">
              {g.rows.map((r) => {
                const canEdit = view.canPlace
                const canRemove = view.canPlace || r.byId === me.id
                return (
                  <li key={r.pid} className="flex flex-col gap-1 py-2.5">
                    <div className="flex items-center gap-3">
                      <ProductThumb product={r.product} variant="row" className="size-14" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{r.product.name}</p>
                        <p className="type-caption">
                          {r.by ? `${r.by} さん・` : ""}
                          {r.addedOn}
                          {r.note ? `・${r.note}` : ""}
                        </p>
                      </div>
                      {canEdit ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label="1つ減らす"
                            disabled={r.qty <= 1}
                            onClick={() => editCart(r.pid, { qty: r.qty - 1 })}
                          >
                            <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
                          </Button>
                          <span className="type-num min-w-9 text-center font-bold">
                            {r.qty}
                            <span className="type-label">{r.unit}</span>
                          </span>
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label="1つ増やす"
                            onClick={() => editCart(r.pid, { qty: r.qty + 1 })}
                          >
                            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
                          </Button>
                        </div>
                      ) : (
                        <span className="type-num font-bold">
                          {r.qty}
                          <span className="type-label">{r.unit}</span>
                        </span>
                      )}
                      {canRemove ? (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${r.product.name}をカゴから外す`}
                          onClick={() => {
                            removeFromCart(r.pid)
                            toast("カゴから外しました")
                          }}
                        >
                          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                        </Button>
                      ) : null}
                    </div>
                    {r.openQty > 0 ? (
                      <Alert variant="warn" className="py-2">
                        <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
                        <AlertTitle>まだ届いていない発注があります</AlertTitle>
                        <AlertDescription>
                          {r.openQty}
                          {r.unit} 発注済みです。二重にならないか確かめてください。
                        </AlertDescription>
                      </Alert>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      {view.canPlace ? (
        <Button variant="order" size="lg" className="h-12 touch:h-16 w-full" onClick={place}>
          <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} data-icon="inline-start" />
          {slot}の発注をする（{view.count}品）
        </Button>
      ) : null}
    </div>
  )
}
