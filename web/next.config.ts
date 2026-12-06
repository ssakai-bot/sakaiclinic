import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // 静的なファイル（HTML・JS・CSS）として書き出す（web/out）。
  // 今の Vercel のプロジェクトはリポジトリの一番上を「ビルドなしの静的サイト」として公開していて、
  // その設定（Root Directory）は持ち主しか変えられない。一番上の vercel.json で web/ をビルドし、
  // web/out をそのまま公開する（docs/08-decisions.md D21）。
  // データは端末の localStorage なので、サーバーの機能（Route Handler・Server Action など）は使っていない
  output: "export",
  // /history → history/index.html のように、ページごとにフォルダを作る。
  // vercel.json の trailingSlash と合わせる（/legacy/ の元のアプリの写真 img/… も正しく読める）
  trailingSlash: true,
  // 静的な書き出しでは、Vercel の画像の最適化（サーバー）を使えない。写真は小さいのでそのまま出す
  images: { unoptimized: true },
  // ビルドした時刻。最初に描く HTML の「今日」に使い、ブラウザで開いた時刻にすぐ描き直す（hooks/use-now.ts）
  env: { BUILD_NOW: new Date().toISOString() },
  experimental: {
    // Next 16 は dev で Turbopack のファイルキャッシュを既定で有効にするが、
    // 回収されずに GB 単位で増え、compaction 中に dev サーバーが止まる。オフにする。
    turbopackFileSystemCacheForDev: false,
  },
}

export default nextConfig
