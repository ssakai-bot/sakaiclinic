"use client"

// シートを開く・閉じる操作。シートの中身（詳細など）からも使うので、出す場所（sheet-host）とは別のファイルに置く
import * as React from "react"

export interface Sheets {
  /** 物品の詳細を開く（開いているシートは閉じて、これだけにする） */
  openDetail: (pid: string) => void
  /** 使用の登録。from="detail" なら詳細に重ねて開く（‹ で詳細に戻れる） */
  openUse: (pid: string, from?: "detail") => void
  /** 発注。from="detail" なら詳細に重ねて開く */
  openOrder: (pid: string, from?: "detail") => void
  close: () => void
}

export const SheetsContext = React.createContext<Sheets | null>(null)

export function useSheets(): Sheets {
  const sheets = React.useContext(SheetsContext)
  if (!sheets) throw new Error("useSheets は SheetsProvider の中で使う")
  return sheets
}

