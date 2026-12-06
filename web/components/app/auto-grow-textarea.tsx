"use client"

// 書いた分だけ縦に伸びる複数行の入力欄（発注のメモなど）。
// Enter は改行（フォームを送らない。textarea の既定の動き）。maxRows 行までは伸び、それを超えたら中でスクロール。
// CSS の field-sizing: content は対応していないブラウザ（古い Safari）があるので、高さは入力のたびに測って決める
import * as React from "react"
import { cn } from "cn"

import { Textarea } from "@/components/ui/textarea"

export function AutoGrowTextarea({
  maxRows = 3,
  className,
  value,
  ...props
}: React.ComponentProps<typeof Textarea> & { maxRows?: number }) {
  const ref = React.useRef<HTMLTextAreaElement>(null)

  // 値が変わるたび（と画面の幅・文字の大きさが変わったとき）に高さを測り直す
  const fit = React.useCallback(() => {
    const el = ref.current
    if (!el) return
    const cs = getComputedStyle(el)
    const lineHeight = parseFloat(cs.lineHeight)
    const padding = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
    const border = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth)
    const max = lineHeight * maxRows + padding + border
    // 一度縮めてから中身の高さを測る（縮めないと、消したときに元の高さのまま残る）
    el.style.height = "auto"
    const needed = el.scrollHeight + border
    el.style.height = `${Math.min(needed, max)}px`
    el.style.overflowY = needed > max ? "auto" : "hidden"
  }, [maxRows])

  React.useLayoutEffect(fit, [fit, value])

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => fit())
    ro.observe(el)
    return () => ro.disconnect()
  }, [fit])

  return (
    <Textarea
      ref={ref}
      rows={1}
      value={value}
      // 1行のときは普通の入力欄と同じくらいの高さ（Textarea 既定の min-h-16 は外す）。タッチでは 44px 以上
      className={cn("min-h-0 py-1 touch:min-h-11 touch:py-2", className)}
      {...props}
    />
  )
}
