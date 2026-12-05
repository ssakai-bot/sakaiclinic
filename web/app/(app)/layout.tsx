import { AppProviders } from "@/components/app/app-providers"

// アプリの画面の外枠。上の帯は画面ごとに題が違うので各画面（AppPage）で出し、
// 役割による外枠の違い（サイドバーの有無）は AppProviders の中で決める（使う人の切り替えでその場で変わるように）
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>
}
