"use client"

// QRを読む（ホームの検索欄の QR ボタン）。元のアプリの scanOpen / scanHit と同じ動き。
// 背面カメラで物品の QR を読むたびに、その物品を1つ「使った」として登録する（続けて何個でも読める）。
// 読む部品は、ブラウザに BarcodeDetector があればそれ、無ければ jsQR（そのときだけ読み込む）。
// 同じ QR を3秒以内にもう一度拾っても登録しない。読めないときは下の欄に物品 ID を入れても登録できる
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { QrCodeIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { qrToId } from "@/lib/domain/qr"
import { totals } from "@/lib/domain/stock"
import { useStore } from "@/lib/store/store"

/** ブラウザの BarcodeDetector（型が TypeScript の標準に無いので、使う分だけ） */
interface Detector {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>
}
type DetectorCtor = new (opts: { formats: string[] }) => Detector

interface LogEntry {
  name: string
  unit: string
  group: string
  undone: boolean
}

export function QrScanner({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QRを読む</DialogTitle>
          <DialogDescription>物品のQRを読むたびに、1つ使用を登録します</DialogDescription>
        </DialogHeader>
        {/* 開いているあいだだけカメラを使う（閉じると中身ごと消えてカメラも止まる） */}
        {open ? <ScannerBody /> : null}
      </DialogContent>
    </Dialog>
  )
}

function ScannerBody() {
  const { state, addUse, cancel } = useStore()
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const [msg, setMsg] = React.useState<{ text: string; bad?: boolean }>({ text: "カメラを起動しています…" })
  const [log, setLog] = React.useState<LogEntry[]>([])
  const [code, setCode] = React.useState("")
  // カメラの繰り返しの中から最新の在庫・関数を読むため ref に持つ
  const latest = React.useRef({ state, addUse })
  React.useEffect(() => {
    latest.current = { state, addUse }
  }, [state, addUse])
  const last = React.useRef({ text: "", at: 0 })

  /** 読んだ文字 → 物品を1つ使用。登録したら true */
  const hit = React.useCallback((text: string): boolean => {
    const t = String(text).trim()
    const now = Date.now()
    const { state: s, addUse: use } = latest.current
    const id = qrToId(t)
    const p = s.products.find((x) => x.id === id && x.active)
    if (!p) {
      if (t !== last.current.text || now - last.current.at > 3000)
        setMsg({ text: "このQRは物品として登録されていません", bad: true })
      last.current = { text: t, at: now }
      return false
    }
    // 同じ QR を何度も拾わない
    if (id === last.current.text && now - last.current.at < 3000) {
      last.current.at = now
      return false
    }
    last.current = { text: id, at: now }
    const left = (totals(s.moves).byProduct.get(p.id) ?? 0) - 1
    const group = use(p.id, 1)
    setLog((l) => [{ name: p.name, unit: p.unit, group, undone: false }, ...l])
    setMsg({ text: `${p.name} 1${p.unit} 使用を登録しました（残り ${left}${p.unit}）` })
    try {
      navigator.vibrate?.(60)
    } catch {
      // 震えない端末は何もしない
    }
    return true
  }, [])

  React.useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer = 0
    const video = videoRef.current
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("nocam")
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
        if (stopped || !video) return
        video.srcObject = stream
        await video.play()
        const Ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
        const det = Ctor ? new Ctor({ formats: ["qr_code"] }) : null
        let jsQR: typeof import("jsqr").default | null = null
        if (!det) {
          try {
            jsQR = (await import("jsqr")).default
          } catch {
            throw new Error("nolib")
          }
        }
        if (stopped) return
        setMsg({ text: "物品のQRにカメラを向けてください（1回読むごとに1つ使用）" })
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        const tick = async () => {
          if (stopped) return
          try {
            if (video.readyState >= 2 && video.videoWidth) {
              if (det) {
                const r = await det.detect(video)
                if (r[0]) hit(r[0].rawValue)
              } else if (jsQR && ctx) {
                // 大きい映像は 640px に縮めて読む（速さのため）
                const k = Math.min(1, 640 / video.videoWidth)
                canvas.width = video.videoWidth * k
                canvas.height = video.videoHeight * k
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
                const r = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
                if (r) hit(r.data)
              }
            }
          } catch {
            // 1コマ読めなくても続ける
          }
          timer = window.setTimeout(tick, 200)
        }
        void tick()
      } catch (e) {
        if (stopped) return
        setMsg({
          bad: true,
          text:
            e instanceof Error && e.message === "nolib"
              ? "QRを読む部品を読み込めませんでした。通信を確認してください。下の欄から登録できます"
              : "カメラを使えませんでした。ブラウザのカメラの許可を確認してください（https のページで使えます）。下の欄からも登録できます",
        })
      }
    }
    void start()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
      if (video) video.srcObject = null
    }
  }, [hit])

  const undo = (i: number) => {
    const l = log[i]
    if (!l || l.undone) return
    cancel(l.group)
    setLog((all) => all.map((x, j) => (j === i ? { ...x, undone: true } : x)))
    setMsg({ text: "取り消しました" })
  }

  return (
    <>
      <div className="relative aspect-square overflow-hidden rounded-lg bg-black">
        <video ref={videoRef} playsInline muted className="size-full object-cover" />
        {/* 読む枠の目安 */}
        <div className="pointer-events-none absolute inset-[18%] rounded-xl border-2 border-white/80" aria-hidden="true" />
      </div>
      <p
        className={cn("type-body min-h-10 font-semibold", msg.bad ? "text-status-low" : "text-foreground")}
        aria-live="polite"
      >
        {msg.text}
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (code.trim()) hit(code)
          setCode("")
        }}
      >
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="物品ID（P-001）"
          aria-label="物品IDを入れて登録"
          autoCapitalize="characters"
          className="type-num text-base"
        />
        <Button type="submit" variant="outline" disabled={!code.trim()}>
          <HugeiconsIcon icon={QrCodeIcon} strokeWidth={2} data-icon="inline-start" />
          登録
        </Button>
      </form>
      {log.length ? (
        <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto" aria-label="読んだ物品">
          {log.map((l, i) => (
            <li
              key={l.group}
              className={cn("flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-1.5", l.undone && "opacity-55")}
            >
              <span className={cn("type-body min-w-0 truncate", l.undone && "line-through")}>
                {l.name} 1{l.unit} 使用
              </span>
              {l.undone ? (
                <span className="type-caption shrink-0">取り消し済み</span>
              ) : (
                <Button variant="ghost" size="sm" className="shrink-0" onClick={() => undo(i)}>
                  取り消す
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}
