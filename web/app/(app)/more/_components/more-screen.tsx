"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  Clock01Icon,
  Download04Icon,
  QrCode01Icon,
  RefreshIcon,
  Settings01Icon,
  TaskDone01Icon,
  Upload04Icon,
  UserSwitchIcon,
} from "@hugeicons/core-free-icons"

import { notYet } from "@/components/app/not-yet"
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
import type { Role } from "@/lib/domain/types"
import { Fragment } from "react"

type Who = "all" | "stock" | "admin"

// 元のアプリの「その他」と同じ並び。who：使える人（stock＝在庫担当・管理者）
const MENU: {
  key: string
  title: string
  description: string
  icon: typeof Clock01Icon
  who: Who
}[] = [
  {
    key: "stock",
    title: "棚卸し",
    description: "数えた数を入れて、アプリの数を直します",
    icon: TaskDone01Icon,
    who: "stock",
  },
  {
    key: "hist",
    title: "履歴",
    description: "いつ・誰が・何を・いくつ",
    icon: Clock01Icon,
    who: "all",
  },
  {
    key: "qr",
    title: "QRラベルの印刷",
    description: "物品ごとのQR（スマホで読むと「使った」を登録）を印刷します",
    icon: QrCode01Icon,
    who: "stock",
  },
  {
    key: "export",
    title: "見積依頼データの出力",
    description: "使っている物品の一覧を、卸業者に渡すCSVにします",
    icon: Download04Icon,
    who: "admin",
  },
  {
    key: "import",
    title: "見積の取り込み",
    description:
      "卸業者から返ってきたCSVを読み、単価と発注先（最安）を更新します",
    icon: Upload04Icon,
    who: "admin",
  },
  {
    key: "admin",
    title: "管理",
    description: "物品・分類・卸業者・使う人の追加と編集",
    icon: Settings01Icon,
    who: "admin",
  },
  {
    key: "user",
    title: "使う人の切り替え（試作用）",
    description: "本番ではログインした人になります",
    icon: UserSwitchIcon,
    who: "all",
  },
  {
    key: "reset",
    title: "例のデータに戻す",
    description: "この端末で登録した内容を消して、最初の状態に戻します",
    icon: RefreshIcon,
    who: "admin",
  },
]

function allowed(who: Who, role: Role) {
  if (who === "all") return true
  if (who === "stock") return role === "buyer" || role === "admin"
  return role === "admin"
}

export function MoreScreen({ role }: { role: Role }) {
  return (
    // スマホ・タブレットは1列。PC はホームと同じ 3:2 の2段で、左にメニュー、右に注意書き
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-8">
      <Card size="sm" className="py-1">
        <ItemGroup>
          {MENU.map((m, i) => {
            const ok = allowed(m.who, role)
            return (
              <Fragment key={m.key}>
                {i > 0 ? <ItemSeparator /> : null}
                <Item asChild size="sm">
                  <button
                    type="button"
                    disabled={!ok}
                    onClick={() => notYet(m.title)}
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
        <Alert>
          <AlertTitle>試作版です</AlertTitle>
          <AlertDescription>
            物品・分類・卸業者・写真は、今の発注管理データベース（AppSheet）から取り込みました。在庫数・使用期限は例の値です。
          </AlertDescription>
        </Alert>
        <Alert>
          <AlertTitle>患者さんの情報は入れないでください</AlertTitle>
          <AlertDescription>
            患者さんの名前・カルテ番号などは、メモ欄も含めてどこにも入力しないでください。
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}
