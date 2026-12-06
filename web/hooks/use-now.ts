"use client"

// 「今日」「あと○日」の基準にする時刻（ISO）。
// アプリは静的なファイルとして書き出すので（next.config.ts の output: "export"）、サーバーで描く HTML には
// ビルドした時刻（BUILD_NOW）しか入れられない。最初の描画（ハイドレーション）はその時刻で HTML と同じに描き、
// 描き終えたらすぐ、ブラウザで開いた時刻に描き直す（localStorage の中身に替わるのと同じタイミング）。
// 画面を開くたび（部品が表示されるたび）に時刻を取り直すので、日をまたいで開き直しても止まらない
import * as React from "react"

/** ビルドした時刻。next.config.ts の env で、サーバーとブラウザの両方に同じ値が埋め込まれる */
const BUILD_NOW = process.env.BUILD_NOW ?? "1970-01-01T00:00:00.000Z"

let openedAt = ""

function subscribe(onChange: () => void): () => void {
  // 表示されたときに「いま」を取り直して、描き直してもらう
  openedAt = new Date().toISOString()
  onChange()
  return () => {}
}

function getSnapshot(): string {
  if (!openedAt) openedAt = new Date().toISOString()
  return openedAt
}

function getServerSnapshot(): string {
  return BUILD_NOW
}

export function useNow(): string {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
