import type { Metadata, Viewport } from "next"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

// 書体は globals.css で Noto Sans JP を読み込む（next/font/google は使わない：
// Vercel のビルドがまれに Google Fonts の取得で失敗するため、パッケージで同梱する）

export const metadata: Metadata = {
  title: "在庫管理｜さいとう内科クリニック",
  description: "さいとう内科クリニックの医療材料・消耗品の在庫管理",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" suppressHydrationWarning className="antialiased">
      <body>
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
