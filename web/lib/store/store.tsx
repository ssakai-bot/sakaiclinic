"use client"

// 画面のメモリに置いた在庫のデータ（デザインの段階の仮の置き場所）。
// 例のデータ（demoState）から始まり、「使った」などの操作で中身が変わる。読み込み直すと例のデータに戻る。
// のちに localStorage → Supabase に置き換えるときは、このファイルの中だけを変える（画面は useStore を使うだけ）
import * as React from "react"

import {
  cancelGroup,
  cancelOrder,
  createOrder,
  recordExpiryOps,
  recordReceive,
  recordUse,
  toggleFavorite,
  type ActionContext,
  type ExpiryOp,
} from "@/lib/domain/actions"
import type { AppState, User } from "@/lib/domain/types"
import { demoCurrentUserId, demoState } from "@/lib/demo/state"

interface Store {
  state: AppState
  /** いま使っている人 */
  me: User
  /** 使った分を記録する。戻り値は取り消しに使う操作の番号（名前を use にしないのは、React の use フックと見分けるため） */
  addUse: (pid: string, n: number) => string
  /** 一度の操作を取り消す */
  cancel: (group: string) => void
  /** 発注を記録する。戻り値は発注の ID（取り消しに使う） */
  addOrder: (o: { pid: string; wid: string; qty: number; note: string }) => string
  /** 発注を取り消す */
  cancelOrder: (orderId: string) => void
  /** 届いた分を記録する（発注から届いたときは orderId）。戻り値は取り消しに使う操作の番号 */
  addReceive: (r: { pid: string; n: number; exp: string | null; orderId: string | null }) => string
  /** 使用期限の登録（棚卸し調整として記録）。戻り値は取り消しに使う操作の番号 */
  addExpiryEdit: (pid: string, ops: ExpiryOp[]) => string
  /** お気に入りに入れる・外す */
  toggleFav: (pid: string) => void
  /** 使う人を切り替える（試作用。本番ではログインした人） */
  setUser: (userId: string) => void
  /** 例のデータに戻す（この画面で登録した内容を消す。使っている人はそのまま） */
  reset: () => void
}

const StoreContext = React.createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<AppState>(demoState)
  // いま使っている人。サーバーで描くときも最初は同じ人（demoCurrentUserId）なので、描いた中身がずれない
  const [userId, setUserId] = React.useState(demoCurrentUserId)
  // 記録に残す「操作した人」。関数を作り直さずに最新の人を読むため ref にも持つ
  const userRef = React.useRef(userId)
  // 新しい ID の通し番号。元のデータの ID（M12 など）と重ならないよう、時刻を混ぜる
  const seq = React.useRef(0)

  const context = React.useCallback(
    (): ActionContext => ({
      userId: userRef.current,
      now: new Date().toISOString(),
      newId: (prefix) => `${prefix}-${Date.now().toString(36)}${(++seq.current).toString(36)}`,
    }),
    []
  )

  const addUse = React.useCallback(
    (pid: string, n: number) => {
      const ctx = context()
      // 取り消しの単位は先に決める（state の更新はあとで走るので、中で作った値は返せない）
      const group = ctx.newId("G")
      setState((s) => recordUse(s, pid, n, group, ctx))
      return group
    },
    [context]
  )

  const cancel = React.useCallback(
    (group: string) => {
      const ctx = context()
      setState((s) => cancelGroup(s, group, ctx))
    },
    [context]
  )

  const addOrder = React.useCallback(
    (o: { pid: string; wid: string; qty: number; note: string }) => {
      const ctx = context()
      const id = ctx.newId("O")
      setState((s) => createOrder(s, { ...o, id }, ctx))
      return id
    },
    [context]
  )

  const cancelOrderById = React.useCallback(
    (orderId: string) => {
      const ctx = context()
      setState((s) => cancelOrder(s, orderId, ctx))
    },
    [context]
  )

  const addReceive = React.useCallback(
    (r: { pid: string; n: number; exp: string | null; orderId: string | null }) => {
      const ctx = context()
      const group = ctx.newId("G")
      setState((s) => recordReceive(s, { ...r, group }, ctx))
      return group
    },
    [context]
  )

  const addExpiryEdit = React.useCallback(
    (pid: string, ops: ExpiryOp[]) => {
      const ctx = context()
      const group = ctx.newId("G")
      setState((s) => recordExpiryOps(s, pid, ops, group, ctx))
      return group
    },
    [context]
  )

  const toggleFav = React.useCallback((pid: string) => setState((s) => toggleFavorite(s, pid)), [])

  const setUser = React.useCallback((id: string) => {
    userRef.current = id
    setUserId(id)
  }, [])

  const reset = React.useCallback(() => setState(demoState), [])

  const me = React.useMemo(
    () => state.users.find((u) => u.id === userId) ?? state.users[0],
    [state.users, userId]
  )

  const value = React.useMemo(
    () => ({
      state,
      me,
      addUse,
      cancel,
      addOrder,
      cancelOrder: cancelOrderById,
      addReceive,
      addExpiryEdit,
      toggleFav,
      setUser,
      reset,
    }),
    [state, me, addUse, cancel, addOrder, cancelOrderById, addReceive, addExpiryEdit, toggleFav, setUser, reset]
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = React.useContext(StoreContext)
  if (!store) throw new Error("useStore は StoreProvider の中で使う")
  return store
}
