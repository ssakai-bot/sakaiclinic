import Link from "next/link"

import { Button } from "@/components/ui/button"

// 画面の移植はこれから。いまはデザインシステムのページへの入口だけ置く
export default function Page() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-title">在庫管理（作り直し中）</h1>
        <p className="type-body text-muted-foreground">
          画面はこれから移します。いまはデザインの規則を確認できます。
        </p>
      </div>
      <Button asChild size="lg" className="self-start">
        <Link href="/design-system">デザインシステムを見る</Link>
      </Button>
    </main>
  )
}
