import { AppProviders } from "@/components/app/app-providers"
import { AppShell } from "@/components/app/app-shell"
import { demoCurrentUser } from "@/lib/demo/state"

// アプリの画面の外枠。上の帯は画面ごとに題が違うので各画面（AppPage）で出し、ここは画面の切り替えだけ
export default function AppLayout({ children }: { children: React.ReactNode }) {
  // 画面の切り替え（スマホは上の帯のメニューボタンのドロップダウン、タブレット・PC は左のサイドバー）は在庫担当・管理者だけ。
  // 現場看護師はホーム1画面
  if (demoCurrentUser().role === "staff") {
    return (
      <AppProviders>
        <div className="flex min-h-svh flex-col">{children}</div>
      </AppProviders>
    )
  }
  return (
    <AppProviders>
      <AppShell>{children}</AppShell>
    </AppProviders>
  )
}
