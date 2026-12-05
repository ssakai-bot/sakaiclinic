"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { InformationCircleIcon } from "@hugeicons/core-free-icons"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ROLE_LABEL } from "@/lib/domain/types"
import { useStore } from "@/lib/store/store"

import { allowedFor, type Who } from "./more-menu"

/**
 * 使える人だけに中身を見せる（その他の項目の画面）。使えない人には「○○ができます」のお知らせだけ。
 * メニューでは押せないが、アドレスを直接開いたり、開いたまま使う人を切り替えたりしたときのため
 */
export function RoleGate({ who, what, children }: { who: Who; what: string; children: React.ReactNode }) {
  const { me } = useStore()
  if (allowedFor(who, me.role)) return <>{children}</>
  return (
    <Alert>
      <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
      <AlertTitle>
        {what}は{who === "admin" ? "管理者" : "在庫担当・管理者"}ができます
      </AlertTitle>
      <AlertDescription>
        今の使う人：{me.name}（{ROLE_LABEL[me.role]}）
      </AlertDescription>
    </Alert>
  )
}
