import { BottomNav } from "@/components/app/bottom-nav"
import { demoCurrentUser } from "@/lib/demo/state"

// アプリの画面の外枠。上の帯は画面ごとに題が違うので各画面（AppPage）で出し、ここは下のタブだけ
export default function AppLayout({ children }: { children: React.ReactNode }) {
  // 下のタブは在庫担当・管理者だけ（現場看護師はホーム1画面）
  const hasNav = demoCurrentUser().role !== "staff"
  return (
    <div className="flex min-h-svh flex-col">
      {children}
      {hasNav ? <BottomNav /> : null}
    </div>
  )
}
