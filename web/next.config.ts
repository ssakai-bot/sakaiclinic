import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: {
    // Next 16 は dev で Turbopack のファイルキャッシュを既定で有効にするが、
    // 回収されずに GB 単位で増え、compaction 中に dev サーバーが止まる。オフにする。
    turbopackFileSystemCacheForDev: false,
  },
}

export default nextConfig
