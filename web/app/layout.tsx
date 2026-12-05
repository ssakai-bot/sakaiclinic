import type { Metadata, Viewport } from "next"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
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
          {/* 元のアプリと同じく画面下中央、下のタブの上に出す。表示時間などの決まりは DESIGN.md §4.1 */}
          <Toaster
            position="bottom-center"
            duration={3000}
            containerAriaLabel="通知"
            offset={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
            mobileOffset={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
          />
        </ThemeProvider>
      </body>
    </html>
  )
}
