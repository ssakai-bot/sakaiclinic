// 短い注意書き・入力の誤りの文の先頭に置く「!」の印（Alert02Icon）。文と同じ行に並べ、色は文に合わせる（currentColor）。
// 大きな注意（Alert）は Alert の中に同じアイコンを置く。こちらは1行の文に添える小さい物
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon } from "@hugeicons/core-free-icons"

export function CautionIcon() {
  return (
    <HugeiconsIcon
      icon={Alert02Icon}
      strokeWidth={2}
      aria-hidden="true"
      className="mr-1 inline-block size-3.5 shrink-0 align-[-2px]"
    />
  )
}
