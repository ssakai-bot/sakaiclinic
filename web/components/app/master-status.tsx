// Supabase から読むあいだ・読めないとき・物品の台帳がまだ空のときに、アプリの代わりに出す画面
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"

export function MasterStatus({
  step,
  canImport,
  count,
  busy,
  onImport,
  onRetry,
}: {
  step: "loading" | "empty" | "error"
  /** 空の台帳に、この端末の内容を入れられる人（管理者）か */
  canImport: boolean
  /** 入れる物品の数 */
  count: number
  busy: boolean
  onImport: () => void
  onRetry: () => void
}) {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-4">
          {step === "loading" ? (
            <p className="flex items-center gap-2">
              <Spinner /> 読み込んでいます
            </p>
          ) : step === "error" ? (
            <>
              <p>データを読めませんでした。通信を確認して、もう一度お試しください。</p>
              <Button onClick={onRetry}>もう一度</Button>
            </>
          ) : canImport ? (
            <>
              <p>
                みんなで使う物品の台帳が、まだ空です。この端末にある物品 <span className="type-num">{count}</span>{" "}
                件と、分類・卸業者・仕入単価を入れます。
              </p>
              <Button disabled={busy} onClick={onImport}>
                {busy ? <Spinner /> : null}
                台帳に入れる
              </Button>
            </>
          ) : (
            <p>物品の台帳がまだ空です。管理者に伝えてください。</p>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
