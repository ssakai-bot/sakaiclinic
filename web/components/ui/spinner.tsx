import { cn } from "cn"
import { HugeiconsIcon } from "@hugeicons/react"
import { Loading03Icon } from "@hugeicons/core-free-icons"

// 生成コードは props を React.ComponentProps<"svg"> と型付けしており、strokeWidth（string | number）が
// HugeiconsIcon の number 型とぶつかって tsc が通らない。HugeiconsIcon 自身の props 型に合わせる
function Spinner({
  className,
  ...props
}: Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon">) {
  return (
    <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} data-slot="spinner" role="status" aria-label="読み込み中" className={cn("size-4 animate-spin", className)} {...props} />
  )
}

export { Spinner }
