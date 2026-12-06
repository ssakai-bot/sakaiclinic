"use client"

// 使う人の切り替え（試作用。元のアプリの shUsers）。本番では、それぞれが自分のアカウントでログインする。
// 役割（現場看護師・在庫担当・管理者）でできることと画面が変わるので、それを確かめるためにある
import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { UserIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { ROLE_LABEL } from "@/lib/domain/types"
import { useStore } from "@/lib/store/store"
import { buildUserChoices } from "@/lib/view/product"

import { useSheets } from "./sheets-context"

export function UsersSheet() {
  const { state, me, setUser } = useStore()
  const { close } = useSheets()
  const router = useRouter()
  const pathname = usePathname()
  const users = React.useMemo(() => buildUserChoices(state), [state])

  const choose = (u: (typeof users)[number]) => {
    setUser(u.id)
    close()
    // 現場看護師はホーム1画面だけ（画面を切り替えるメニューがない）なので、ほかの画面にいたらホームへ
    if (u.role === "staff" && pathname !== "/") router.push("/")
    toast(`${u.name}（${ROLE_LABEL[u.role]}）に切り替えました`)
  }

  return (
    <>
      <p className="type-body text-muted-foreground">
        試作用です。本番では、それぞれが自分のアカウントでログインします。権限によってできることが変わります。
      </p>
      <ItemGroup className="gap-0 rounded-lg border has-data-[size=sm]:gap-0">
        {users.map((u, i) => (
          <React.Fragment key={u.id}>
            {i > 0 ? <ItemSeparator className="my-0" /> : null}
            <Item size="sm">
              <ItemMedia variant="icon">
                <HugeiconsIcon icon={UserIcon} strokeWidth={2} />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="max-w-full">{u.name}</ItemTitle>
                <ItemDescription>{ROLE_LABEL[u.role]}</ItemDescription>
              </ItemContent>
              <ItemActions>
                {u.id === me.id ? (
                  <Badge variant="ok">使用中</Badge>
                ) : (
                  <Button variant="outline" onClick={() => choose(u)}>
                    この人にする
                  </Button>
                )}
              </ItemActions>
            </Item>
          </React.Fragment>
        ))}
      </ItemGroup>
    </>
  )
}
