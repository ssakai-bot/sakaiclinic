"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, ArrowRight01Icon, InformationCircleIcon } from "@hugeicons/core-free-icons"

import { allowedFor, menuItemsFor } from "@/components/app/more-menu"
import { useMoreAction } from "@/components/app/use-more-action"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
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
import { useSimple, useStore } from "@/lib/store/store"
import { Fragment } from "react"

export function MoreScreen() {
  const { me } = useStore()
  const role = me.role
  const run = useMoreAction()
  // シンプル表示では在庫の数の管理（試作の注意の「在庫数は例の値」も）を出さない
  const simple = useSimple()
  return (
    // スマホ・タブレットは1列。PC はホームと同じ 3:2 の2段で、左にメニュー、右に注意書き
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-(--page-gap)">
      <Card size="sm" className="py-1">
        <ItemGroup>
          {menuItemsFor(role, simple).map((m, i) => {
            const ok = allowedFor(m.who, role)
            return (
              <Fragment key={m.key}>
                {i > 0 ? <ItemSeparator /> : null}
                <Item asChild size="sm">
                  <button
                    type="button"
                    disabled={!ok}
                    onClick={() => run(m)}
                    className="text-left disabled:opacity-50"
                  >
                    <ItemMedia variant="icon">
                      <HugeiconsIcon icon={m.icon} strokeWidth={2} />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>{m.title}</ItemTitle>
                      <ItemDescription>
                        {ok
                          ? m.description
                          : m.who === "admin"
                            ? "管理者だけが使えます"
                            : "在庫担当・管理者が使えます"}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        strokeWidth={2}
                        className="size-4 text-muted-foreground"
                      />
                    </ItemActions>
                  </button>
                </Item>
              </Fragment>
            )
          })}
        </ItemGroup>
      </Card>
      <div className="flex flex-col gap-4">
        {/* お知らせは「i」、守ってほしい注意は「!」と琥珀色（シートの注意と同じ warn） */}
        {simple ? null : (
          <Alert>
            <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
            <AlertTitle>試作版です</AlertTitle>
            <AlertDescription>
              物品・分類・卸業者・写真は、今の発注管理データベースから取り込みました。在庫数・使用期限は例の値です。
            </AlertDescription>
          </Alert>
        )}
        <Alert variant="warn">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>患者さんの情報は入れないでください</AlertTitle>
          <AlertDescription>
            患者さんの名前・カルテ番号などは、メモ欄も含めてどこにも入力しないでください。
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}
