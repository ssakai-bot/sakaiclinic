// 物品の QR の絵（印刷用）。黒い四角を1本の path にまとめ、周りに2マスの白い余白を付ける（元のアプリの qrSvg と同じ）
import * as React from "react"
import qrcode from "qrcode-generator"
import { cn } from "cn"

export function QrSvg({ text, className }: { text: string; className?: string }) {
  const { n, d } = React.useMemo(() => {
    const q = qrcode(0, "M")
    q.addData(text)
    q.make()
    const size = q.getModuleCount()
    let path = ""
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (q.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`
    return { n: size, d: path }
  }, [text])
  return (
    <svg
      viewBox={`-2 -2 ${n + 4} ${n + 4}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR"
      className={cn("block shrink-0", className)}
    >
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  )
}
