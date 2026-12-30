"use client"

// シートを開く・閉じる操作。シートの中身（詳細など）からも使うので、出す場所（sheet-host）とは別のファイルに置く
import * as React from "react"

/**
 * どこから開いたか。渡すと今のシートに重ねて開き、左上の「‹」で戻れる。
 * detail＝物品の詳細から、pick＝物品を選ぶシートから
 */
export type OpenedFrom = "detail" | "pick"

/** 納品・入荷の登録の対象：発注から届いた（orderId）か、発注によらない入荷（pid） */
export type ReceiveTarget = { orderId: string } | { pid: string }

export interface Sheets {
  /** 物品の詳細を開く（開いているシートは閉じて、これだけにする） */
  openDetail: (pid: string) => void
  /** 使用の登録 */
  openUse: (pid: string, from?: OpenedFrom) => void
  /** 発注のカゴ（必要な物を入れておく。在庫担当・管理者は午前・午後にここから発注する） */
  openCart: () => void
  /** カゴに入れる（旧「発注」。物品を選んで数・卸業者を決める） */
  openOrder: (pid: string, from?: OpenedFrom) => void
  /** 納品の登録（発注から）・入荷の登録（発注によらない） */
  openReceive: (target: ReceiveTarget, from?: OpenedFrom) => void
  /** 発注によらない入荷の物品を選ぶ → 選ぶと入荷の登録を重ねて開く */
  openPickForReceive: () => void
  /** 卸業者ごとの発注リスト（注文文のコピー） */
  openOrderList: (wid: string) => void
  /** いま発注にした分の発注文（卸業者ごと。at はその回の時刻） */
  openPlaced: (at: string) => void
  /** 使用期限の登録（期限ごとの数を直す。在庫担当・管理者） */
  openExpiry: (pid: string, from?: OpenedFrom) => void
  /** 使う人の切り替え（試作用） */
  openUsers: () => void
  /** 物品の編集（pid）・追加（null）。管理者だけ */
  openEditProduct: (pid: string | null, from?: OpenedFrom) => void
  /** QR を読んで「使った」を登録したあとの知らせ（取り消せる）。group は取り消しの単位 */
  openUsedByQr: (pid: string, group: string) => void
  /** 取り返しのつかない操作の前の確認（AlertDialog）。シートの上にも出せる */
  confirm: (c: ConfirmOptions) => void
  close: () => void
}

export interface ConfirmOptions {
  /** 「〜しますか」 */
  title: string
  /** 何が起きるか（記録は残るか、戻せるか） */
  description: string
  /** 実行するボタンの文字（「戻す」「取り消す」） */
  okLabel: string
  /** 消す・取り消す操作なら赤（destructive） */
  danger?: boolean
  onOk: () => void
}

export const SheetsContext = React.createContext<Sheets | null>(null)

export function useSheets(): Sheets {
  const sheets = React.useContext(SheetsContext)
  if (!sheets) throw new Error("useSheets は SheetsProvider の中で使う")
  return sheets
}
